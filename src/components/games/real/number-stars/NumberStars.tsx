import { useEffect, useMemo, useRef, useState } from 'react';

import { ProgressBar } from '@/components/ui/Feedback';

import { useGameSound } from '@/components/games/learning/kit/settings';
import { useRoundLog } from '@/components/games/shared/roundLog';

import { numberWord } from '../content';
import { shuffle } from '../shuffle';
import type { EngineProps, NumberStarsLevel } from '../types';

import styles from './NumberStars.module.css';

/**
 * «نجوم الأرقام» — the number is said in words («ثلاثة عشر»); the child collects the star that
 * carries it in digits. One attempt per number: whatever star the child picks is recorded and the
 * game moves on. No timer.
 * (In the adventure world the same rounds are platform missions — see `arcade/missions.ts`.)
 */
export function NumberStars({ level, onComplete, random }: EngineProps<NumberStarsLevel>) {
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const finished = useRef(false);
  const recordRound = useRoundLog();
  const sound = useGameSound();
  const total = level.rounds.length;
  const current = level.rounds[round];
  const stars = useMemo(
    () => (current ? shuffle([current.target, ...current.others], random) : []),
    [current, random],
  );

  useEffect(() => {
    if (finished.current || round < total) return;
    finished.current = true;
    onComplete([
      {
        label: 'الإجابات الصحيحة',
        value: `${correct.toString()} من ${total.toString()}`,
      },
    ]);
  }, [round, total, correct, onComplete]);

  const tap = (value: number) => {
    if (!current) return;
    const isCorrect = value === current.target;
    recordRound({
      prompt: `اجمع النجمة التي عليها الرقم: ${numberWord(current.target)}`,
      childAnswer: value.toString(),
      correctAnswer: current.target.toString(),
      isCorrect,
      attempts: 1,
    });
    if (isCorrect) setCorrect((count) => count + 1);
    sound(round + 1 < total ? 'tap' : 'win');
    setRound((index) => index + 1);
  };

  return (
    <div className={styles.game}>
      <p className={styles.prompt}>
        اجمع النجمة التي عليها الرقم: <strong>{current ? numberWord(current.target) : ''}</strong>
      </p>
      <ProgressBar
        label="الأرقام"
        value={Math.min(round, total)}
        max={total}
        tone="success"
        showLabel
        valueText={`${Math.min(round, total).toString()} من ${total.toString()}`}
      />
      <ul className={styles.sky} aria-label="النجوم">
        {stars.map((value, index) => (
          <li key={`${round.toString()}-${value.toString()}`} data-shelf={index % 3}>
            <button
              type="button"
              className={styles.star}
              aria-label={`نجمة: ${value.toString()}`}
              onClick={() => {
                tap(value);
              }}
            >
              <span aria-hidden="true">{value}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
