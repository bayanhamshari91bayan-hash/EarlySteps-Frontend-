import {
  ArrowBigLeft,
  ArrowBigRight,
  ArrowBigUp,
  Hand,
  Lightbulb,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { outOf } from '@/components/games/learning/kit/format';
import { useLearningSettings } from '@/components/games/learning/kit/settings';
import { speakArabic, stopSpeech } from '@/components/games/learning/kit/speech';
import { LEVEL_LABELS } from '@/components/games/learning/registry';
import type { LearningGameProps } from '@/components/games/learning/types';
import type { Difficulty } from '@/components/games/real/types';
import { cx } from '@/utils/classNames';

import { pictureUri, svgDataUri } from './art/pictures';
import { worldArt } from './art/worlds';
import { playSfx } from './audio';
import { buildAdventure, WORLD_IDS, WORLDS, type MissionSpec, type WorldId } from './content';
import { addMetrics, EMPTY_METRICS, type MissionMetrics } from './mission';
import type { AdventureController, Direction, FeedbackTone, HudState } from './types';

import styles from './LetterAdventure.module.css';

const LEVELS: readonly Difficulty[] = ['easy', 'medium', 'hard'];

type Phase =
  | { kind: 'setup' }
  | { kind: 'play' }
  | { kind: 'between'; nextWorld: boolean }
  | { kind: 'failed' };

type Overlay = 'none' | 'pause' | 'exit' | 'help';

const KEYS: Record<string, Direction | 'jump' | 'pause' | undefined> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  Escape: 'pause',
  KeyP: 'pause',
};

function canDraw(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    return document.createElement('canvas').getContext('2d') !== null;
  } catch {
    return false;
  }
}

function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${String(minutes)} د ${String(rest)} ث` : `${String(rest)} ث`;
}

function worldThumb(world: WorldId): string[] {
  const art = worldArt(world);
  return [svgDataUri(art.sky), svgDataUri(art.far), svgDataUri(art.mid)];
}

/**
 * «مغامرة الحروف»: a 2D side-scrolling platformer (Phaser 3, Arcade physics) in which the child
 * walks and jumps through three illustrated worlds to collect the letters of a word in reading
 * order, then goes through the door the word unlocks. The React side holds the HUD (word panel,
 * picture, progress, sound/pause/exit), the touch controls and the educational measures; the
 * Phaser world (loaded on demand) holds the play. Results stay in this session only.
 */
export function LetterAdventure({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const settings = useLearningSettings();
  const supported = useMemo(() => canDraw(), []);
  const [difficulty, setDifficulty] = useState<Difficulty>(level);
  const [startWorld, setStartWorld] = useState<WorldId>('garden');
  const [assist, setAssist] = useState(level === 'easy');
  const [guidance, setGuidance] = useState(level !== 'hard');
  const [touch, setTouch] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches,
  );
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' });
  const [missions, setMissions] = useState<MissionSpec[]>([]);
  const [index, setIndex] = useState(0);
  const [hud, setHud] = useState<HudState | null>(null);
  const [loading, setLoading] = useState(true);
  const [overlay, setOverlay] = useState<Overlay>('none');
  const [feedback, setFeedback] = useState<{
    tone: FeedbackTone;
    text: string;
  } | null>(null);
  const [totals, setTotals] = useState<MissionMetrics>(EMPTY_METRICS);
  const [held, setHeld] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<AdventureController | null>(null);
  const live = useRef({
    muted: settings.muted,
    volume: settings.volume,
    guidance,
    missions,
    index,
    totals,
  });
  useLayoutEffect(() => {
    live.current = {
      muted: settings.muted,
      volume: settings.volume,
      guidance,
      missions,
      index,
      totals,
    };
  });
  const playTime = useRef({ total: 0, since: 0 });

  const mission = missions[index];
  const playing = phase.kind === 'play';
  const paused = overlay !== 'none';

  // ── time on task (pauses and menus excluded) ──
  const clockStart = useCallback(() => {
    if (playTime.current.since === 0) playTime.current.since = performance.now();
  }, []);
  const clockStop = useCallback(() => {
    if (playTime.current.since !== 0) {
      playTime.current.total += performance.now() - playTime.current.since;
      playTime.current.since = 0;
    }
  }, []);

  const speak = useCallback((text: string) => {
    const { muted, volume, guidance: on } = live.current;
    if (!muted && on && text) speakArabic(text, { volume });
  }, []);

  const finish = useCallback(
    (metrics: MissionMetrics, completedAll: boolean) => {
      clockStop();
      stopSpeech();
      const seconds = Math.round(playTime.current.total / 1000);
      const total = live.current.missions.length;
      onComplete([
        {
          label: 'الكلمات المكتملة',
          value: outOf(metrics.wordsCompleted, total),
        },
        { label: 'حروف صحيحة', value: String(metrics.correctLetters) },
        { label: 'حروف غير صحيحة', value: String(metrics.incorrectLetters) },
        { label: 'محاولات الالتقاط', value: String(metrics.attempts) },
        { label: 'التلميحات المستخدمة', value: String(metrics.hintsUsed) },
        ...(metrics.wrongDoors > 0
          ? [{ label: 'أبواب غير صحيحة', value: String(metrics.wrongDoors) }]
          : []),
        {
          label: completedAll ? 'زمن إنجاز المهام' : 'زمن اللعب قبل الإنهاء',
          value: formatSeconds(seconds),
        },
      ]);
    },
    [clockStop, onComplete],
  );

  // ── the Phaser world: created once per adventure, destroyed when leaving ──
  const adventureKey = missions.length > 0 ? (missions[0]?.id ?? '') : '';
  useEffect(() => {
    const node = host.current;
    if (!adventureKey || !node) return;
    let active = true;
    void import('./engine')
      .then(({ createAdventure }) => {
        if (!active) return;
        const game = createAdventure(
          node,
          { mode, assist, random },
          {
            ready: () => {
              if (!active) return;
              setLoading(false);
              clockStart();
              node.focus({ preventScroll: true });
            },
            hud: (state) => {
              if (active) setHud(state);
            },
            feedback: (tone, text) => {
              if (active) setFeedback({ tone, text });
            },
            sfx: (name) => {
              if (!live.current.muted) playSfx(name, live.current.volume);
            },
            speak,
            missionDone: (metrics) => {
              if (!active) return;
              const sum = addMetrics(live.current.totals, metrics);
              setTotals(sum);
              const next = live.current.index + 1;
              const list = live.current.missions;
              if (next >= list.length) {
                finish(sum, true);
                return;
              }
              clockStop();
              setPhase({
                kind: 'between',
                nextWorld: list[next]?.world !== list[next - 1]?.world,
              });
            },
            fail: () => {
              if (active) setPhase({ kind: 'failed' });
            },
          },
        );
        controller.current = game;
        // Bring the whole game (HUD + world) into view.
        node.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        const first = live.current.missions[live.current.index];
        if (first) game.startMission(first);
      })
      .catch(() => {
        if (active) setPhase({ kind: 'failed' });
      });
    return () => {
      active = false;
      controller.current?.destroy();
      controller.current = null;
      stopSpeech();
    };
    // The world is built once per adventure; later changes go through the controller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adventureKey]);

  useEffect(() => {
    controller.current?.setAssist(assist);
  }, [assist]);

  useEffect(() => {
    controller.current?.setPaused(paused || phase.kind !== 'play');
    if (paused || phase.kind !== 'play') clockStop();
    else if (!loading) clockStart();
  }, [paused, phase.kind, loading, clockStart, clockStop]);

  // ── keyboard: arrows / A D, Space / Up to jump, Esc or P to pause ──
  useEffect(() => {
    if (!playing) return;
    const down = (event: KeyboardEvent) => {
      const action = KEYS[event.code];
      if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      const onControl =
        target instanceof HTMLButtonElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement;
      if (action === 'pause') {
        event.preventDefault();
        setOverlay((current) => (current === 'none' ? 'pause' : 'none'));
        return;
      }
      if (overlay !== 'none') return;
      if (action === 'jump' && event.code === 'Space' && onControl) return;
      event.preventDefault();
      if (action === 'jump') {
        if (!event.repeat) controller.current?.jump();
      } else {
        controller.current?.input(action, true);
      }
    };
    const up = (event: KeyboardEvent) => {
      const action = KEYS[event.code];
      if (action === 'left' || action === 'right') controller.current?.input(action, false);
    };
    const release = () => {
      controller.current?.releaseAll();
      setHeld({ left: false, right: false });
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') {
        release();
        setOverlay((current) => (current === 'none' ? 'pause' : current));
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [playing, overlay]);

  // ── actions ──
  const start = () => {
    playSfx('tap', settings.muted ? 0 : settings.volume);
    playTime.current = { total: 0, since: 0 };
    setTotals(EMPTY_METRICS);
    setIndex(0);
    setHud(null);
    setFeedback(null);
    setOverlay('none');
    setLoading(true);
    setMissions(buildAdventure(difficulty, startWorld, random));
    setPhase({ kind: 'play' });
  };

  const continueAdventure = () => {
    const next = index + 1;
    const spec = missions[next];
    if (!spec) return;
    setIndex(next);
    setHud(null);
    setFeedback(null);
    setPhase({ kind: 'play' });
    controller.current?.startMission(spec);
    host.current?.focus({ preventScroll: true });
  };

  const restartMission = () => {
    setOverlay('none');
    setFeedback(null);
    controller.current?.restart();
    host.current?.focus({ preventScroll: true });
  };

  const replayInstructions = () => {
    if (!mission) return;
    setFeedback({ tone: 'info', text: mission.instruction });
    if (settings.muted) settings.setMuted(false);
    speakArabic(mission.instruction, { volume: settings.volume });
  };

  const resume = () => {
    setOverlay('none');
    host.current?.focus({ preventScroll: true });
  };

  const exitNow = () => {
    setOverlay('none');
    finish(totals, false);
  };

  const press = (
    direction: Direction,
    down: boolean,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    if (down) event.currentTarget.setPointerCapture(event.pointerId);
    controller.current?.input(direction, down);
    setHeld((current) => ({ ...current, [direction]: down }));
  };

  // ── setup: the map of worlds, difficulty and assistance (difficulty ≠ environment) ──
  if (!supported) {
    return (
      <section className={styles.shell} data-scene="garden" aria-label="مغامرة الحروف">
        <p className={styles.notice} role="status">
          لا يدعم هذا الجهاز الرسم التفاعلي، لذلك لا يمكن فتح المغامرة هنا. جرّب متصفحًا آخر.
        </p>
      </section>
    );
  }

  if (phase.kind === 'setup') {
    return (
      <section
        className={styles.shell}
        data-scene={startWorld}
        aria-labelledby="adventure-setup-title"
      >
        <h3 id="adventure-setup-title" className={styles.setupTitle}>
          اختر عالمك
        </h3>
        <p className={styles.setupLead}>
          تحرّك بالأسهم أو بالأزرار، واقفز، واجمع حروف الكلمة بالترتيب لتفتح الباب. لا وقت محدد ولا
          خسارة.
        </p>
        <ul className={styles.worlds} aria-label="العوالم">
          {WORLD_IDS.map((world, i) => (
            <li key={world}>
              <button
                type="button"
                className={cx(styles.worldCard, startWorld === world && styles.worldCardOn)}
                aria-pressed={startWorld === world}
                onClick={() => {
                  setStartWorld(world);
                }}
              >
                <span className={styles.thumb} aria-hidden="true">
                  {worldThumb(world).map((src) => (
                    <img key={src.slice(-40)} src={src} alt="" />
                  ))}
                  <span className={styles.thumbNumber}>{String(i + 1)}</span>
                </span>
                <strong>{WORLDS[world].name}</strong>
                <small>{WORLDS[world].tagline}</small>
              </button>
            </li>
          ))}
        </ul>
        <fieldset className={styles.choices}>
          <legend>مستوى التعلّم</legend>
          {LEVELS.map((value) => (
            <button
              key={value}
              type="button"
              className={cx(styles.chip, difficulty === value && styles.chipOn)}
              aria-pressed={difficulty === value}
              onClick={() => {
                setDifficulty(value);
                setAssist(value === 'easy');
                setGuidance(value !== 'hard');
              }}
            >
              {LEVEL_LABELS[value].name}
              <small>{LEVEL_LABELS[value].ages}</small>
            </button>
          ))}
        </fieldset>
        <div className={styles.toggles}>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={assist}
              onChange={(event) => {
                setAssist(event.target.checked);
              }}
            />
            <span>
              مساعدة الحركة
              <small>قفزة أعلى، وقفزة ثانية في الهواء، والمس الحرف لتطير إليه</small>
            </span>
          </label>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={guidance}
              onChange={(event) => {
                setGuidance(event.target.checked);
              }}
            />
            <span>
              الإرشاد الصوتي
              <small>تُقرأ التعليمات وأسماء الحروف بصوت الجهاز إن توفّر</small>
            </span>
          </label>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={touch}
              onChange={(event) => {
                setTouch(event.target.checked);
              }}
            />
            <span>
              أزرار اللمس على الشاشة
              <small>للأجهزة اللوحية والهواتف</small>
            </span>
          </label>
        </div>
        <button type="button" className={styles.startButton} onClick={start}>
          <Play aria-hidden="true" />
          ابدأ المغامرة
        </button>
      </section>
    );
  }

  const world = mission?.world ?? startWorld;
  const missionsInWorld = missions.filter((item) => item.world === world);
  const wordInWorld = missionsInWorld.findIndex((item) => item.id === mission?.id) + 1;
  const worldNumber = WORLD_IDS.indexOf(world) + 1;
  const showPicture = mission ? !mission.hideWord || hud?.wordComplete === true : false;
  const nextMission = missions[index + 1];

  return (
    <section
      className={styles.shell}
      data-scene={world}
      data-playing={phase.kind === 'play' ? 'true' : 'false'}
      aria-label={`مغامرة الحروف — ${WORLDS[world].name}`}
    >
      <header className={styles.hud}>
        <div className={styles.target}>
          <span className={styles.picture}>
            {mission && showPicture ? (
              <img src={pictureUri(mission.picture)} alt={`صورة ${mission.word}`} />
            ) : (
              <span className={styles.mystery} aria-label="الكلمة مخفية: اقرأ اللغز">
                ؟
              </span>
            )}
          </span>
          <span className={styles.where}>
            <strong>{`العالم ${String(worldNumber)}: ${WORLDS[world].name}`}</strong>
            <small>{`الكلمة ${String(Math.max(1, wordInWorld))} من ${String(missionsInWorld.length)}`}</small>
          </span>
        </div>

        <div className={styles.wordPanel}>
          {hud?.wordComplete && mission ? (
            <p className={styles.wordDone} aria-live="polite">
              {mission.word}
            </p>
          ) : (
            <ol className={styles.slots} aria-label="لوحة بناء الكلمة" dir="rtl">
              {(
                hud?.slots ??
                mission?.letters.map((letter, i) => ({
                  letter,
                  filled: mission.given[i] ?? false,
                  given: mission.given[i] ?? false,
                  next: false,
                })) ??
                []
              ).map((slot, i) => {
                const visible = slot.filled || (mission?.showGhost ?? false);
                return (
                  <li
                    key={i}
                    className={cx(
                      styles.slot,
                      slot.filled && styles.slotFilled,
                      slot.given && styles.slotGiven,
                      slot.next && styles.slotNext,
                      slot.next && (hud?.hintLevel ?? 0) > 0 && styles.slotHint,
                      !slot.filled && visible && styles.slotGhost,
                    )}
                    aria-label={
                      slot.filled
                        ? `الحرف ${slot.letter}`
                        : slot.next
                          ? 'الحرف التالي'
                          : 'حرف لم يُجمع بعد'
                    }
                  >
                    {visible || ((hud?.hintLevel ?? 0) > 0 && slot.next) ? slot.letter : ''}
                  </li>
                );
              })}
            </ol>
          )}
          <div className={styles.progress}>
            <progress
              value={index + (hud?.wordComplete ? 1 : 0)}
              max={missions.length}
              aria-label="التقدّم في المغامرة"
            />
            <span>{`${String(index + 1)} / ${String(missions.length)}`}</span>
          </div>
        </div>

        <div className={styles.tools}>
          <button
            type="button"
            className={styles.tool}
            onClick={replayInstructions}
            aria-label="أعد التعليمات"
          >
            <Volume2 aria-hidden="true" />
            <span>التعليمات</span>
          </button>
          {mode === 'training' ? (
            <button
              type="button"
              className={cx(styles.tool, styles.hintTool)}
              disabled={!playing || paused || loading}
              onClick={() => {
                controller.current?.hint();
                host.current?.focus({ preventScroll: true });
              }}
            >
              <Lightbulb aria-hidden="true" />
              <span>مساعدة</span>
            </button>
          ) : null}
          <button
            type="button"
            className={styles.tool}
            aria-pressed={settings.muted}
            aria-label={settings.muted ? 'تشغيل الأصوات' : 'كتم الأصوات'}
            onClick={() => {
              stopSpeech();
              settings.setMuted(!settings.muted);
            }}
          >
            {settings.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            <span>{settings.muted ? 'صامت' : 'صوت'}</span>
          </button>
          <button
            type="button"
            className={styles.tool}
            disabled={!playing || loading}
            onClick={() => {
              setOverlay(overlay === 'pause' ? 'none' : 'pause');
            }}
          >
            {overlay === 'pause' ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            <span>{overlay === 'pause' ? 'متابعة' : 'إيقاف مؤقت'}</span>
          </button>
          <button
            type="button"
            className={styles.tool}
            onClick={() => {
              setOverlay('exit');
            }}
          >
            <LogOut aria-hidden="true" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      {mission ? <p className={styles.instruction}>{mission.instruction}</p> : null}

      <div className={styles.stage}>
        <div
          ref={host}
          className={styles.canvasHost}
          data-letter-adventure-host=""
          tabIndex={0}
          role="application"
          aria-label="عالم اللعبة: استخدم الأسهم للحركة والمسافة للقفز"
          onContextMenu={(event) => {
            event.preventDefault();
          }}
        />
        <p
          className={cx(styles.feedback, feedback && styles[`feedback_${feedback.tone}`])}
          role="status"
          aria-live="polite"
        >
          {feedback ? (
            <>
              <span aria-hidden="true">
                {feedback.tone === 'good' ? '✔' : feedback.tone === 'try' ? '↺' : 'ℹ'}
              </span>
              {feedback.text}
            </>
          ) : null}
        </p>
        {loading && phase.kind === 'play' ? (
          <div className={styles.overlay} role="status">
            <span className={styles.loader} aria-hidden="true" />
            نجهّز عالم المغامرة…
          </div>
        ) : null}
        {phase.kind === 'failed' ? (
          <div className={styles.overlay} role="alert">
            تعذّر فتح عالم اللعبة على هذا الجهاز.
            <button type="button" className={styles.menuButton} onClick={exitNow}>
              إنهاء
            </button>
          </div>
        ) : null}
        {phase.kind === 'between' && nextMission ? (
          <div
            className={cx(styles.overlay, styles.overlayCard)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adventure-next-title"
          >
            <h3 id="adventure-next-title">
              {phase.nextWorld ? 'أحسنت! انتقل إلى عالم جديد' : 'أحسنت! كلمة جديدة'}
            </h3>
            <p>
              {phase.nextWorld ? WORLDS[nextMission.world].name : 'ابحث عن حروف الكلمة التالية.'}
            </p>
            {phase.nextWorld ? (
              <span className={styles.thumbLarge} aria-hidden="true">
                {worldThumb(nextMission.world).map((src) => (
                  <img key={src.slice(-40)} src={src} alt="" />
                ))}
              </span>
            ) : null}
            <button
              type="button"
              className={styles.startButton}
              onClick={continueAdventure}
              autoFocus
            >
              <Play aria-hidden="true" />
              تابع المغامرة
            </button>
          </div>
        ) : null}
        {overlay === 'pause' ? (
          <div
            className={cx(styles.overlay, styles.overlayCard)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adventure-pause-title"
          >
            <h3 id="adventure-pause-title">استراحة</h3>
            <button type="button" className={styles.startButton} onClick={resume} autoFocus>
              <Play aria-hidden="true" />
              متابعة اللعب
            </button>
            <button type="button" className={styles.menuButton} onClick={restartMission}>
              <RotateCcw aria-hidden="true" />
              ابدأ هذه الكلمة من جديد
            </button>
            <button
              type="button"
              className={styles.menuButton}
              onClick={() => {
                setOverlay('help');
                replayInstructions();
              }}
            >
              <Volume2 aria-hidden="true" />
              اسمع التعليمات
            </button>
            <button
              type="button"
              className={styles.menuButton}
              onClick={() => {
                setOverlay('exit');
              }}
            >
              <LogOut aria-hidden="true" />
              خروج
            </button>
          </div>
        ) : null}
        {overlay === 'help' && mission ? (
          <div
            className={cx(styles.overlay, styles.overlayCard)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adventure-help-title"
          >
            <h3 id="adventure-help-title">كيف ألعب؟</h3>
            <p>{mission.instruction}</p>
            <ul className={styles.helpList}>
              <li>الأسهم أو A و D: المشي يمينًا ويسارًا.</li>
              <li>المسافة أو السهم للأعلى: القفز.</li>
              <li>الحروف تُقرأ من اليمين إلى اليسار، والباب في نهاية الطريق على اليسار.</li>
              {assist ? <li>مع مساعدة الحركة: المس الحرف لتطير إليه.</li> : null}
            </ul>
            <button type="button" className={styles.startButton} onClick={resume} autoFocus>
              <Play aria-hidden="true" />
              فهمت، لنكمل
            </button>
          </div>
        ) : null}
        {overlay === 'exit' ? (
          <div
            className={cx(styles.overlay, styles.overlayCard)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="adventure-exit-title"
          >
            <h3 id="adventure-exit-title">هل تريد إنهاء المغامرة؟</h3>
            <p>ستظهر لك نتيجة ما أنجزته حتى الآن.</p>
            <button type="button" className={styles.startButton} onClick={resume} autoFocus>
              <Play aria-hidden="true" />
              لا، أكمل اللعب
            </button>
            <button type="button" className={styles.menuButton} onClick={exitNow}>
              <LogOut aria-hidden="true" />
              نعم، أنهِ المغامرة
            </button>
          </div>
        ) : null}
      </div>

      <div className={styles.footer}>
        {touch ? (
          <div
            className={styles.touch}
            dir="ltr"
            onContextMenu={(event) => {
              event.preventDefault();
            }}
          >
            <div className={styles.pad}>
              <button
                type="button"
                className={cx(styles.padButton, held.left && styles.padHeld)}
                aria-label="امشِ يسارًا"
                disabled={!playing || paused}
                onPointerDown={(event) => {
                  press('left', true, event);
                }}
                onPointerUp={(event) => {
                  press('left', false, event);
                }}
                onPointerCancel={(event) => {
                  press('left', false, event);
                }}
                onLostPointerCapture={() => {
                  controller.current?.input('left', false);
                  setHeld((current) => ({ ...current, left: false }));
                }}
              >
                <ArrowBigLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className={cx(styles.padButton, held.right && styles.padHeld)}
                aria-label="امشِ يمينًا"
                disabled={!playing || paused}
                onPointerDown={(event) => {
                  press('right', true, event);
                }}
                onPointerUp={(event) => {
                  press('right', false, event);
                }}
                onPointerCancel={(event) => {
                  press('right', false, event);
                }}
                onLostPointerCapture={() => {
                  controller.current?.input('right', false);
                  setHeld((current) => ({ ...current, right: false }));
                }}
              >
                <ArrowBigRight aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              className={cx(styles.padButton, styles.jumpButton)}
              aria-label="اقفز"
              disabled={!playing || paused}
              onPointerDown={(event) => {
                event.preventDefault();
                controller.current?.jump();
              }}
            >
              <ArrowBigUp aria-hidden="true" />
              <span>قفز</span>
            </button>
          </div>
        ) : null}
        <div className={styles.footerTools}>
          <label className={styles.toggleSmall}>
            <input
              type="checkbox"
              checked={assist}
              onChange={(event) => {
                setAssist(event.target.checked);
              }}
            />
            <Hand aria-hidden="true" />
            مساعدة الحركة
          </label>
          <label className={styles.toggleSmall}>
            <input
              type="checkbox"
              checked={touch}
              onChange={(event) => {
                setTouch(event.target.checked);
              }}
            />
            أزرار اللمس
          </label>
          <label className={styles.toggleSmall}>
            <input
              type="checkbox"
              checked={guidance}
              onChange={(event) => {
                setGuidance(event.target.checked);
              }}
            />
            الإرشاد الصوتي
          </label>
          <span className={styles.keysHelp}>
            الأسهم أو A/D للمشي · المسافة للقفز · Esc للاستراحة
          </span>
        </div>
      </div>
    </section>
  );
}
