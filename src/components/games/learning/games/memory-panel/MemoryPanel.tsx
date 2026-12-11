import { Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { randomInt } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './MemoryPanel.module.css';

const KEYS = [
  { symbol: '★', name: 'نجمة', tone: '#fbbf24' },
  { symbol: '●', name: 'دائرة', tone: '#60a5fa' },
  { symbol: '▲', name: 'مثلث', tone: '#f87171' },
  { symbol: '■', name: 'مربع', tone: '#34d399' },
  { symbol: '◆', name: 'معيّن', tone: '#a78bfa' },
  { symbol: '♥', name: 'قلب', tone: '#f472b6' },
  { symbol: '✚', name: 'زائد', tone: '#2dd4bf' },
  { symbol: '☾', name: 'هلال', tone: '#fde047' },
  { symbol: '⬢', name: 'سداسي', tone: '#fb923c' },
] as const;

const PANEL: Record<Difficulty, { keys: number; start: number; on: number }> = {
  easy: { keys: 4, start: 2, on: 900 },
  medium: { keys: 6, start: 3, on: 800 },
  hard: { keys: 9, start: 4, on: 700 },
};
const ROUNDS = 5;
const GAP_MS = 300;

/** Control panel: watch the buttons light up one after another, then press them in the same order. */
export function MemoryPanel({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const panel = PANEL[level];
  const keys = KEYS.slice(0, panel.keys);
  // One long sequence; each round uses a longer prefix (with a fresh tail after a miss).
  const base = useMemo(
    () =>
      Array.from({ length: panel.start + ROUNDS + 4 }, () => randomInt(0, panel.keys - 1, random)),
    [panel, random],
  );
  const [sequence, setSequence] = useState(base);
  const [length, setLength] = useState(panel.start);
  const [round, setRound] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [showing, setShowing] = useState(false);
  const [watched, setWatched] = useState(false);
  const [input, setInput] = useState<number[]>([]);
  const [correct, setCorrect] = useState(0);
  const [longest, setLongest] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const timers = useRef<number[]>([]);
  const sound = useGameSound();

  useEffect(
    () => () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
      });
    },
    [],
  );

  const show = () => {
    timers.current.forEach((id) => {
      window.clearTimeout(id);
    });
    timers.current = [];
    setInput([]);
    setShowing(true);
    sequence.slice(0, length).forEach((key, i) => {
      const at = i * (panel.on + GAP_MS);
      timers.current.push(
        window.setTimeout(() => {
          setLit(key);
        }, at),
      );
      timers.current.push(
        window.setTimeout(() => {
          setLit(null);
        }, at + panel.on),
      );
    });
    timers.current.push(
      window.setTimeout(
        () => {
          setShowing(false);
          setWatched(true);
        },
        length * (panel.on + GAP_MS),
      ),
    );
  };

  const advance = (ok: boolean) => {
    const nextCorrect = correct + (ok ? 1 : 0);
    const nextLongest = ok ? Math.max(longest, length) : longest;
    setCorrect(nextCorrect);
    setLongest(nextLongest);
    setLocked(true);
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      setInput([]);
      setWatched(false);
      if (round + 1 >= ROUNDS) {
        sound('win');
        onComplete([
          { label: 'سلاسل صحيحة', value: outOf(nextCorrect, ROUNDS) },
          { label: 'أطول سلسلة', value: String(nextLongest) },
          { label: 'أخطاء', value: String(mistakes + (ok ? 0 : 1)) },
        ]);
        return;
      }
      setRound(round + 1);
      if (ok) {
        setLength(length + 1);
        return;
      }
      setSequence([
        ...sequence.slice(0, length - 1),
        ...Array.from({ length: 6 }, () => randomInt(0, panel.keys - 1, random)),
      ]);
    }, 1200);
  };

  const press = (key: number) => {
    if (!watched || showing || locked) return;
    const next = [...input, key];
    setInput(next);
    setLit(key);
    window.setTimeout(() => {
      setLit(null);
    }, 220);
    const position = next.length - 1;
    if (sequence[position] !== key) {
      sound('wrong');
      if (mode === 'training') {
        setMistakes(mistakes + 1);
        setFeedback({
          tone: 'try',
          text: `الزر رقم ${String(position + 1)} مختلف. شاهد مرة أخرى.`,
        });
        setInput([]);
        setWatched(false);
        return;
      }
      setMistakes(mistakes + 1);
      setFeedback({ tone: 'info', text: 'تم تسجيل الإجابة.' });
      advance(false);
      return;
    }
    sound('tap');
    if (next.length < length) return;
    sound('correct');
    setFeedback(
      mode === 'training'
        ? { tone: 'good', text: `أحسنت! تذكّرت ${String(length)} أزرار.` }
        : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    advance(true);
  };

  return (
    <GameFrame
      scene="space"
      place="لوحة التحكم"
      instruction={
        watched ? 'اضغط الأزرار بالترتيب الذي أضاءت به.' : 'اضغط «شاهد» وتابع الأزرار المضيئة.'
      }
      step={{ current: round + 1, total: ROUNDS }}
      mode={mode}
      hints={['قل اسم كل شكل يضيء.', `السلسلة فيها ${String(length)} أزرار.`]}
      feedback={feedback}
    >
      <div className={styles.station}>
        <p className={styles.status} aria-live="polite">
          {showing ? 'شاهد…' : `${String(input.length)} من ${String(length)}`}
        </p>
        <div
          className={cx(styles.panel, styles[`panel${String(panel.keys)}`])}
          role="group"
          aria-label="أزرار اللوحة"
        >
          {keys.map((key, i) => (
            <button
              key={key.name}
              type="button"
              className={cx(styles.key, lit === i && styles.keyLit)}
              style={{ '--key-tone': key.tone } as CSSProperties}
              aria-label={key.name}
              disabled={!watched || showing || locked}
              onClick={() => {
                press(i);
              }}
            >
              <span aria-hidden="true">{key.symbol}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className={kit.primary}
          onClick={show}
          disabled={showing || locked || (watched && mode === 'assessment')}
        >
          {watched ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}
          {watched ? 'شاهد مرة أخرى' : 'شاهد'}
        </button>
      </div>
    </GameFrame>
  );
}
