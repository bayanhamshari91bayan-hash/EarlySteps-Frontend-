import { ServerImage } from '@/components/shared/ServerImage';
import { useRoundLog } from '@/components/games/shared/roundLog';
import { mediaKeys } from '@/services/media/localMedia';
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Guide } from '../shared/Adventure';
import { GameAudio } from '../shared/gameAudio';
import { playSoundEffect, type SoundEffect } from '@/components/players/soundEffects';
import type { Difficulty } from '../real/types';
import type { Mission } from './missions';
import type { launch, View } from './engine';
import './play.css';

interface Stats {
  correct: number;
  total: number;
  mistakes: number;
  seconds: number;
}
interface Props {
  id: string;
  difficulty: Difficulty;
  make: () => Mission[];
  children: ReactNode;
  finish?: (stats: Stats) => void;
  choose?: (id: string) => void;
  selection?: readonly string[];
  sound?: (fx: SoundEffect) => void;
}
type Control = ReturnType<typeof launch>;
const empty: View = {
  message: '',
  points: 0,
  order: [],
  done: false,
  mistakes: 0,
  held: '',
  hint: '',
};
const arrows = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
} as const;
const keys = { left: '←', right: '→', up: '↑', down: '↓' };
const names = { left: 'يسار', right: 'يمين', up: 'أعلى أو قفز', down: 'أسفل' };
export function Arcade(props: Props) {
  const [classic, setClassic] = useState(false);
  const [failed, fail] = useState(false);
  if (typeof CanvasRenderingContext2D === 'undefined') return <>{props.children}</>;
  if (classic || failed)
    return (
      <>
        {failed ? (
          <p role="status">تعذّر فتح العالم. يمكنك اللعب بالتحكم المباشر.</p>
        ) : (
          <button
            className="arc-switch"
            type="button"
            onClick={() => {
              setClassic(false);
            }}
          >
            العودة للمغامرة من البداية
          </button>
        )}
        {props.children}
      </>
    );
  return (
    <Journey
      {...props}
      fallback={() => {
        setClassic(true);
      }}
      fail={() => {
        fail(true);
      }}
    />
  );
}
function Journey(props: Props & { fallback: () => void; fail: () => void }) {
  const [missions] = useState(props.make);
  const [index, setIndex] = useState(0);
  const [stats, setStats] = useState({ correct: 0, total: 0, mistakes: 0 });
  const [started] = useState(() => performance.now());
  const [view, setView] = useState(empty);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const audio = useContext(GameAudio);
  const host = useRef<HTMLDivElement>(null),
    control = useRef<Control | null>(null);
  const live = useRef(props);
  const advancing = useRef(false);
  const mission = missions[index];
  const recordRound = useRoundLog();
  const { id, difficulty, selection } = props;
  useLayoutEffect(() => {
    live.current = props;
  });
  const audible = useRef(audio);
  useLayoutEffect(() => {
    audible.current = audio;
  }, [audio]);
  useEffect(() => {
    const node = host.current;
    if (!node || !mission) return;
    let active = true;
    advancing.current = false;
    const fallback = () => {
      if (active) live.current.fail();
    };
    const timer = window.setTimeout(fallback, 15000);
    void import('./engine')
      .then(({ launch: boot }) => {
        if (!active) return;
        const game = boot(node, id, mission, difficulty === 'easy', {
          update: setView,
          choose: (value) => {
            live.current.choose?.(value);
          },
          sound: (fx) => {
            if (live.current.sound) live.current.sound(fx);
            else if (audible.current) playSoundEffect(fx);
          },
          ready: () => {
            window.clearTimeout(timer);
            if (active) setReady(true);
          },
          fail: fallback,
        });
        control.current = game;
        game.select(live.current.selection ?? []);
      })
      .catch(fallback);
    const release = () => control.current?.releaseAll();
    const keydown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
      if (Object.hasOwn(arrows, e.key)) {
        e.preventDefault();
        if (!e.repeat) control.current?.move(arrows[e.key as keyof typeof arrows]);
      } else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!e.repeat) control.current?.action();
      }
    };
    const keyup = (e: KeyboardEvent) => {
      if (Object.hasOwn(arrows, e.key))
        control.current?.release(arrows[e.key as keyof typeof arrows]);
    };
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', release);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', release);
      control.current?.destroy();
      control.current = null;
    };
  }, [id, mission, difficulty]);
  useEffect(() => {
    control.current?.select(selection ?? []);
  }, [selection]);
  if (!mission) return <>{props.children}</>;
  const plan = mission.mode === 'plan';
  const directions =
    mission.mode === 'maze' ||
    [
      'target-catch',
      'memory-match',
      'listen-choose',
      'balloon-pop',
      'pattern-logic',
      'number-match',
      'focus-challenge',
    ].includes(id);
  const instruction =
    id === 'word-reading'
      ? 'خذ الكلمة ثم المس صندوق البريد الأحمر.'
      : id === 'word-scramble' && difficulty !== 'easy'
        ? 'المس التربة لكشف الحرف ثم اجمع الحروف بالترتيب.'
        : mission.mode === 'echo'
          ? 'المس الأضواء بالترتيب أو أعد العرض.'
          : mission.mode === 'order'
            ? 'المس القطع بالترتيب أو اسحبها إلى الشريط العلوي.'
            : mission.mode === 'repair'
              ? 'اسحب القطعة إلى الفراغ أو المسها.'
              : mission.mode === 'maze'
                ? 'حرّك الشخصية بالأسهم أو اسحب داخل المتاهة.'
                : mission.mode === 'cargo'
                  ? 'المس الغرض ثم الدكان أو اسحبه إليه.'
                  : 'المس هدفك لتصل إليه. استخدم الأسهم لاستكشاف بقية العالم.';
  function advance() {
    if (!mission || advancing.current) return;
    advancing.current = true;
    // One mission = one round for the specialist (client revision 2026-12-11).
    recordRound({
      prompt: mission.story,
      childAnswer:
        view.mistakes === 0
          ? 'أنجزها من أول محاولة'
          : `أنجزها بعد ${String(view.mistakes)} محاولات غير صحيحة`,
      correctAnswer: null,
      isCorrect: view.mistakes === 0,
      attempts: view.mistakes + 1,
    });
    const next = {
      correct: stats.correct + Number(view.mistakes === 0),
      total: stats.total + 1,
      mistakes: stats.mistakes + view.mistakes,
    };
    if (index + 1 === missions.length) {
      props.finish?.({ ...next, seconds: Math.round((performance.now() - started) / 1000) });
      return;
    }
    setStats(next);
    setView(empty);
    setReady(false);
    setPaused(false);
    setIndex(index + 1);
  }
  return (
    <div className="arc" dir="rtl" data-mode={mission.mode}>
      <div className="arc-head">
        <div>
          {!plan && (
            <small>
              المهمة {index + 1} من {missions.length}
            </small>
          )}
          <h3>{mission.story}</h3>
        </div>
        <Guide
          instruction={
            mission.mode === 'listen'
              ? (mission.clue ?? mission.story)
              : mission.story + ' ' + instruction
          }
        />
      </div>
      {mission.pattern && id === 'balloon-pop' && (
        <div className="arc-pattern" dir="ltr">
          {mission.pattern.map((row, i) => (
            <div key={i}>
              {row.map((v, j) => (
                <b key={j}>{v ?? '?'}</b>
              ))}
            </div>
          ))}
        </div>
      )}
      {!plan && <progress aria-label="تقدّم المهمة" value={view.points} max={mission.goal} />}
      <div className="arc-scene">
        <div ref={host} className="arc-host" tabIndex={0} role="group" aria-label={instruction} />
        {plan &&
          mission.items.map((item, i) =>
            item.picture ? (
              <div key={item.id} className="arc-picture" data-picture={i}>
                <ServerImage
                  path={item.picture}
                  mediaKey={mediaKeys.option(item.id)}
                  alt={item.label}
                  fallback={<span>{item.label || 'صورة غير متاحة'}</span>}
                />
                {item.label && <small>{item.label}</small>}
              </div>
            ) : null,
          )}
        {(!ready || paused || view.done) && (
          <div className="arc-overlay">
            {view.done ? (
              <>
                <strong>أحسنت! اكتملت المهمة</strong>
                <button type="button" onClick={advance}>
                  {index + 1 === missions.length ? 'عرض نتيجة الرحلة' : 'المهمة التالية'}
                </button>
              </>
            ) : paused ? (
              <button
                type="button"
                onClick={() => {
                  control.current?.pause(false);
                  setPaused(false);
                }}
              >
                متابعة اللعب
              </button>
            ) : (
              'نجهّز عالمك…'
            )}
          </div>
        )}
      </div>
      {!mission.maze && mission.mode !== 'echo' && !view.done && (
        <div className="arc-map" dir="ltr" aria-label="استكشف العالم">
          {[0, 0.25, 0.5, 0.75, 1].map((v, i) => (
            <button
              type="button"
              key={v}
              aria-label={'انتقل إلى الجزء ' + String(i + 1)}
              onClick={() => control.current?.travel(v)}
            >
              {i === 0 ? 'البداية' : i === 4 ? 'النهاية' : '◆'}
            </button>
          ))}
        </div>
      )}
      <div className="arc-strip" role="status">
        {view.held && <b>معك {view.held} · </b>}
        {view.message || instruction} {view.hint}
      </div>
      {view.order.length > 0 && (
        <div className="arc-order">
          {view.order.map((v, i) => (
            <span key={i}>{v}</span>
          ))}
        </div>
      )}
      {plan && (
        <div className="arc-order">
          {selection?.map((v, i) => (
            <span key={v}>
              {i + 1} · {mission.items.find((t) => t.id === v)?.label}
            </span>
          ))}
        </div>
      )}
      {!view.done && (
        <div className="arc-controls">
          <div dir="ltr">
            {(['left', 'up', 'down', 'right'] as const)
              .filter((d) => directions || d !== 'down')
              .map((d) => (
                <button
                  type="button"
                  key={d}
                  aria-label={names[d]}
                  disabled={!ready || paused}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    control.current?.move(d);
                  }}
                  onLostPointerCapture={() => control.current?.release(d)}
                  onPointerUp={() => control.current?.release(d)}
                  onClick={(e) => {
                    if (e.detail === 0) {
                      control.current?.move(d);
                      window.setTimeout(() => control.current?.release(d), 200);
                    }
                  }}
                >
                  {keys[d]}
                </button>
              ))}
          </div>
          {id === 'word-reading' && (
            <button type="button" disabled={paused} onClick={() => control.current?.deliver()}>
              أرسل الرسالة
            </button>
          )}
          {mission.mode !== 'maze' && (
            <button
              type="button"
              disabled={!ready || paused}
              onClick={() => control.current?.action()}
            >
              التقط الأقرب
            </button>
          )}
          {!plan && (
            <button type="button" disabled={paused} onClick={() => control.current?.hint()}>
              {mission.mode === 'echo' ? 'أعد الأضواء' : 'تلميح'}
            </button>
          )}
          <button
            type="button"
            disabled={!ready}
            onClick={() => {
              control.current?.pause(!paused);
              setPaused(!paused);
            }}
          >
            {paused ? 'متابعة' : 'استراحة'}
          </button>
        </div>
      )}
      {plan && (
        <button type="button" onClick={() => props.choose?.('')}>
          تراجع عن آخر اختيار
        </button>
      )}
      <button className="arc-switch" type="button" onClick={props.fallback}>
        {plan ? 'الاختيار المباشر' : 'اللعب بالتحكم المباشر من البداية'}
      </button>
    </div>
  );
}
