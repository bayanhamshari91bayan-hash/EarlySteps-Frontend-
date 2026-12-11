import { Flag } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { diffRounds, type Cell, type ChangeKind } from './differences';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './SpotDifference.module.css';

const CHANGE_TEXT: Record<ChangeKind, string> = {
  missing: 'شيء اختفى',
  swapped: 'شيء تغيّر إلى شيء آخر',
  bigger: 'شيء تغيّر حجمه',
  turned: 'شيء انقلب',
  moved: 'شيء تحرّك من مكانه',
};

function Picture({ art }: { art: Cell['left'] }) {
  if (!art) return null;
  return (
    <span
      className={styles.art}
      style={{
        transform: `translateX(${String(art.shift)}%) rotate(${String(art.rotation)}deg) scale(${String(art.scale)})`,
      }}
    >
      <Art id={art.art} />
    </span>
  );
}

/** Spot the difference: compare two city pictures and touch each meaningful change in either one. */
export function SpotDifference({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => diffRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const [totalFound, setTotalFound] = useState(0);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];
  if (!round) return null;

  const finishRound = (foundNow: number) => {
    setLocked(true);
    const total = totalFound + foundNow;
    setTotalFound(total);
    window.setTimeout(() => {
      setLocked(false);
      setFound([]);
      setFeedback(null);
      if (index + 1 < rounds.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      const all = rounds.reduce((sum, entry) => sum + entry.differences, 0);
      onComplete([
        { label: 'اختلافات وجدتها', value: outOf(total, all) },
        { label: 'لمسات في غير مكانها', value: String(misses) },
      ]);
    }, 1100);
  };

  const touch = (cell: Cell, side: 'left' | 'right') => {
    if (locked || found.includes(cell.index)) return;
    if (!cell.change) {
      sound('wrong');
      setMisses(misses + 1);
      setWrong(`${side}-${String(cell.index)}`);
      window.setTimeout(() => {
        setWrong(null);
      }, 400);
      setFeedback(
        mode === 'training'
          ? { tone: 'try', text: 'هذا الشيء متشابه في الصورتين. قارن مرة أخرى.' }
          : null,
      );
      return;
    }
    sound('correct');
    const next = [...found, cell.index];
    setFound(next);
    setFeedback(
      mode === 'training' ? { tone: 'good', text: `أحسنت! ${CHANGE_TEXT[cell.change]}.` } : null,
    );
    if (next.length === round.differences) finishRound(next.length);
  };

  const remaining = round.cells.find((cell) => cell.change && !found.includes(cell.index));
  const renderScene = (side: 'left' | 'right', label: string) => (
    <div className={styles.sceneWrap}>
      <p className={styles.sceneLabel}>{label}</p>
      <div
        className={styles.scene}
        style={{ gridTemplateColumns: `repeat(${String(round.cols)}, 1fr)` }}
        dir="ltr"
        role="group"
        aria-label={label}
      >
        {round.cells.map((cell) => {
          const done = found.includes(cell.index);
          const art = cell[side];
          return (
            <button
              key={cell.index}
              type="button"
              className={cx(
                styles.cell,
                done && styles.cellFound,
                wrong === `${side}-${String(cell.index)}` && kit.shake,
              )}
              aria-label={`${label}، الموضع ${String(cell.index + 1)}${done ? '، اختلاف تم إيجاده' : ''}`}
              aria-pressed={done}
              onClick={() => {
                touch(cell, side);
              }}
            >
              <Picture art={art} />
              {done ? (
                <span className={styles.ring} aria-hidden="true">
                  ✓
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <GameFrame
      scene="city"
      place="شارع المدينة"
      instruction={`في الصورتين ${String(round.differences)} اختلافات. المس كل اختلاف.`}
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={
        remaining?.change
          ? [
              `ابحث عن ${CHANGE_TEXT[remaining.change]}.`,
              `الاختلاف في الصف ${String(Math.floor(remaining.index / round.cols) + 1)}.`,
            ]
          : []
      }
      feedback={feedback}
      tools={
        mode === 'assessment' ? (
          <button
            type="button"
            className={kit.tool}
            disabled={locked}
            onClick={() => {
              finishRound(found.length);
            }}
          >
            <Flag aria-hidden="true" />
            <span className={kit.toolText}>لا أجد المزيد</span>
          </button>
        ) : null
      }
    >
      <p className={kit.note}>{`وجدت ${String(found.length)} من ${String(round.differences)}`}</p>
      <div className={styles.pair}>
        {renderScene('left', 'الصورة الأولى')}
        {renderScene('right', 'الصورة الثانية')}
      </div>
    </GameFrame>
  );
}
