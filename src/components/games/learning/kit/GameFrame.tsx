import { Lightbulb, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { startBackgroundMusic, stopBackgroundMusic } from '@/components/players/backgroundMusic';
import { cx } from '@/utils/classNames';

import type { PlayMode } from '../types';
import { useLearningSettings } from './settings';
import { speakArabic, stopSpeech } from './speech';

import styles from './kit.module.css';

export type Scene =
  | 'school'
  | 'library'
  | 'home'
  | 'market'
  | 'city'
  | 'space'
  | 'factory'
  | 'workshop'
  | 'construction'
  | 'studio'
  | 'garden'
  | 'geometry'
  | 'restaurant'
  | 'lab';

export type FeedbackTone = 'good' | 'try' | 'info';

export interface Feedback {
  tone: FeedbackTone;
  text: string;
}

/** A shape next to every feedback message, so meaning never depends on colour alone. */
const FEEDBACK_MARK: Record<FeedbackTone, string> = { good: '✔', try: '↺', info: 'ℹ' };

export interface GameFrameProps {
  scene: Scene;
  /** Name of the place, e.g. «مرسم الحروف». */
  place: string;
  instruction: string;
  /** What the audio button says; defaults to the instruction. */
  speech?: string;
  /** Round progress (1-based current). */
  step?: { current: number; total: number };
  mode: PlayMode;
  /** Progressive hint text (training only). Each press reveals the next hint. */
  hints?: readonly string[];
  onHint?: (level: number) => void;
  feedback?: Feedback | null;
  /** Extra controls in the tool bar (undo, reset …). */
  tools?: ReactNode;
  children: ReactNode;
}

/**
 * The shared frame of a learning game: the place (environment), the instruction with optional
 * Arabic audio and volume, round progress (numbers + shapes, never colour only), a progressive
 * hint button in training mode only, a soft background tune (muted with the sound switch), and a
 * polite live region for gentle feedback.
 */
export function GameFrame({
  scene,
  place,
  instruction,
  speech,
  step,
  mode,
  hints = [],
  onHint,
  feedback = null,
  tools,
  children,
}: GameFrameProps) {
  const settings = useLearningSettings();
  const [audioMissing, setAudioMissing] = useState(false);
  // Hints restart whenever the instruction (the task) changes.
  const [hint, setHint] = useState({ instruction, level: 0 });
  const hintLevel = hint.instruction === instruction ? hint.level : 0;
  const setHintLevel = (level: number) => {
    setHint({ instruction, level });
  };
  useEffect(() => stopSpeech, []);
  // A soft background tune starts with the child's first touch (browsers block sound before
  // that) and follows the mute switch and volume.
  const [musicStarted, setMusicStarted] = useState(false);
  useEffect(() => {
    if (musicStarted && !settings.muted && settings.volume > 0) {
      startBackgroundMusic(settings.volume);
    } else {
      stopBackgroundMusic();
    }
  }, [musicStarted, settings.muted, settings.volume]);
  useEffect(() => stopBackgroundMusic, []);
  const startMusic = () => {
    if (musicStarted) return;
    setMusicStarted(true);
    // Start inside the touch itself so the browser allows the sound.
    if (!settings.muted && settings.volume > 0) startBackgroundMusic(settings.volume);
  };

  const listen = () => {
    if (settings.muted) {
      settings.setMuted(false);
    }
    setAudioMissing(!speakArabic(speech ?? instruction, { volume: settings.volume }));
  };
  const visibleHint = hintLevel > 0 ? hints[Math.min(hintLevel, hints.length) - 1] : undefined;

  return (
    <section
      className={styles.frame}
      data-scene={scene}
      aria-label={place}
      onPointerDownCapture={startMusic}
      onKeyDownCapture={startMusic}
    >
      <header className={styles.frameBar}>
        <span className={styles.place}>{place}</span>
        {step ? (
          <ol
            className={styles.steps}
            aria-label={`الجولة ${String(step.current)} من ${String(step.total)}`}
          >
            {Array.from({ length: step.total }, (_, i) => (
              <li
                key={i}
                className={cx(
                  styles.stepDot,
                  i + 1 < step.current && styles.stepDone,
                  i + 1 === step.current && styles.stepNow,
                )}
                aria-hidden="true"
              >
                {i + 1 < step.current ? '✓' : String(i + 1)}
              </li>
            ))}
          </ol>
        ) : null}
        <div className={styles.frameTools}>
          {tools}
          <button
            type="button"
            className={styles.tool}
            onClick={listen}
            aria-label="اسمع التعليمات"
          >
            <Volume2 aria-hidden="true" />
          </button>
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
            <span className={styles.toolText}>{settings.muted ? 'صامت' : 'صوت'}</span>
          </button>
          <label className={styles.volume}>
            <span className="visually-hidden">مستوى الصوت</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={settings.volume}
              onChange={(event) => {
                settings.setVolume(Number(event.target.value));
              }}
            />
          </label>
          {mode === 'training' && hints.length > 0 ? (
            <button
              type="button"
              className={cx(styles.tool, styles.hintTool)}
              onClick={() => {
                const next = Math.min(hintLevel + 1, hints.length);
                setHintLevel(next);
                onHint?.(next);
              }}
            >
              <Lightbulb aria-hidden="true" />
              <span className={styles.toolText}>مساعدة</span>
            </button>
          ) : null}
        </div>
      </header>
      <p className={styles.instruction}>{instruction}</p>
      {audioMissing ? (
        <p className={styles.note} role="status">
          لا يتوفر صوت عربي على هذا الجهاز. التعليمات مكتوبة أعلاه.
        </p>
      ) : null}
      {visibleHint ? (
        <p className={styles.hint} role="note">
          <Lightbulb aria-hidden="true" />
          {visibleHint}
        </p>
      ) : null}
      <div className={styles.stage}>{children}</div>
      <p
        className={cx(styles.feedback, feedback && styles[`feedback_${feedback.tone}`])}
        role="status"
        aria-live="polite"
      >
        {feedback ? (
          <>
            <span aria-hidden="true">{FEEDBACK_MARK[feedback.tone]}</span>
            {feedback.text}
          </>
        ) : null}
      </p>
    </section>
  );
}
