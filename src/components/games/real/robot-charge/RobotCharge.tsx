import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { cx } from '@/utils/classNames';

import { useGameSound } from '@/components/games/learning/kit/settings';
import { useRoundLog } from '@/components/games/shared/roundLog';

import { numberChoices } from '../numberChoices';
import type { EngineProps, RobotChargeLevel } from '../types';

import styles from './RobotCharge.module.css';

type Mood = 'calm' | 'happy' | 'oops';

/** A friendly robot drawn in SVG; its eyes and mouth follow the last answer. */
function Robot({ mood, charge }: { mood: Mood; charge: number }) {
  const mouth =
    mood === 'happy'
      ? 'M44 66 Q60 80 76 66'
      : mood === 'oops'
        ? 'M46 72 Q60 64 74 72'
        : 'M46 70 H74';
  return (
    <svg
      className={cx(styles.robot, mood === 'happy' && styles.hop)}
      viewBox="0 0 120 150"
      aria-hidden="true"
    >
      <line x1="60" y1="8" x2="60" y2="24" stroke="#64748b" strokeWidth="4" />
      <circle cx="60" cy="8" r="6" fill={charge > 0 ? '#22c55e' : '#f59e0b'} />
      <rect
        x="22"
        y="24"
        width="76"
        height="62"
        rx="18"
        fill="#cbd5e1"
        stroke="#475569"
        strokeWidth="4"
      />
      <circle cx="44" cy="50" r="10" fill="#1e293b" />
      <circle cx="76" cy="50" r="10" fill="#1e293b" />
      <circle cx="47" cy="47" r="3" fill="#fff" />
      <circle cx="79" cy="47" r="3" fill="#fff" />
      <path d={mouth} fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
      <rect x="10" y="44" width="12" height="22" rx="5" fill="#94a3b8" />
      <rect x="98" y="44" width="12" height="22" rx="5" fill="#94a3b8" />
      <rect
        x="32"
        y="90"
        width="56"
        height="44"
        rx="10"
        fill="#e2e8f0"
        stroke="#475569"
        strokeWidth="4"
      />
      <rect
        x="48"
        y="98"
        width="24"
        height="28"
        rx="4"
        fill="#fff"
        stroke="#475569"
        strokeWidth="3"
      />
      <rect x="51" y={123 - 22 * charge} width="18" height={22 * charge} fill="#22c55e" />
      <rect x="40" y="134" width="12" height="12" rx="3" fill="#64748b" />
      <rect x="68" y="134" width="12" height="12" rx="3" fill="#64748b" />
    </svg>
  );
}

/**
 * «شحن الروبوت» — subtraction. The robot asks «ما ناتج 16 − 8؟» and the child gets one answer per
 * question: it is recorded and the game moves on. Each answered question fills one battery cell
 * (green when right, grey when not). No timer (calm play for children who need more time).
 */
export function RobotCharge({
  level,
  onComplete,
  random = Math.random,
}: EngineProps<RobotChargeLevel>) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [mood, setMood] = useState<Mood>('calm');
  const finished = useRef(false);
  const recordRound = useRoundLog();
  const sound = useGameSound();
  const total = level.problems.length;
  const problem = level.problems[index];
  const result = problem ? problem.a - problem.b : 0;
  const choices = useMemo(
    () => numberChoices(result, level.choices, random),
    [result, level.choices, random],
  );

  useEffect(() => {
    if (finished.current || index < total) return;
    finished.current = true;
    onComplete([
      {
        label: 'الإجابات الصحيحة',
        value: `${results.filter(Boolean).length.toString()} من ${total.toString()}`,
      },
    ]);
  }, [index, total, results, onComplete]);

  const answer = (value: number) => {
    if (!problem) return;
    const isCorrect = value === result;
    recordRound({
      prompt: `ما ناتج ${problem.a.toString()} − ${problem.b.toString()}؟`,
      childAnswer: value.toString(),
      correctAnswer: result.toString(),
      isCorrect,
      attempts: 1,
    });
    setResults((current) => [...current, isCorrect]);
    setMood(isCorrect ? 'happy' : 'calm');
    sound(index + 1 < total ? 'tap' : 'win');
    setIndex((current) => current + 1);
  };

  const charged = results.filter(Boolean).length;

  return (
    <div className={styles.game}>
      <div className={styles.lab}>
        <p className={styles.question} aria-live="polite">
          {problem ? (
            <>ما ناتج {`${problem.a.toString()} − ${problem.b.toString()}`}؟</>
          ) : (
            'اكتمل الشحن!'
          )}
        </p>
        <Robot mood={mood} charge={total ? charged / total : 0} />
      </div>
      <div
        className={styles.battery}
        role="progressbar"
        aria-label="شحن البطارية"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={charged}
        aria-valuetext={`${charged.toString()} من ${total.toString()}`}
        style={{ '--cells': total.toString() } as CSSProperties}
      >
        {Array.from({ length: total }, (_, cell) => (
          <span
            key={cell}
            className={cx(
              styles.cell,
              results[cell] === true && styles.full,
              results[cell] === false && styles.missed,
            )}
            data-cell={cell}
          />
        ))}
      </div>
      {problem && (
        <div className={styles.choices} role="group" aria-label="اختر الناتج">
          {choices.map((value) => (
            <button
              key={`${index.toString()}-${value.toString()}`}
              type="button"
              className={styles.choice}
              onClick={() => {
                answer(value);
              }}
            >
              {value}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
