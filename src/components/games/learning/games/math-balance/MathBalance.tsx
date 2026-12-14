import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { useRoundLog } from '@/components/games/shared/roundLog';
import { cx } from '@/utils/classNames';

import { GameFrame } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { balanceRounds, beamAngle } from './balance';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './MathBalance.module.css';

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);

function Block({ value, fixed = false }: { value: number; fixed?: boolean }) {
  return (
    <span
      className={cx(styles.block, fixed && styles.fixed)}
      style={{ blockSize: `${String(1.6 + value * 0.12)}rem` }}
    >
      {value}
    </span>
  );
}

/**
 * Math balance: the beam tilts by the real difference; the child adds (or removes) number blocks
 * and presses «تم». One attempt per round (client revision 2026-12-12): the pan is recorded,
 * right or not, and the next balance appears. No feedback text.
 */
export function MathBalance({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => balanceRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [pan, setPan] = useState<number[]>(() => rounds[0]?.start ?? []);
  const [correct, setCorrect] = useState(0);
  const sound = useGameSound();
  const recordRound = useRoundLog();
  const round = rounds[index];

  const update = (next: number[]) => {
    if (!round) return;
    sound('tap');
    setPan(next);
  };

  const submit = () => {
    if (!round) return;
    const left = sum(round.left);
    const right = sum(pan);
    const isCorrect = right === left;
    recordRound({
      prompt: `وازن الميزان: الكفة الأخرى ${round.left.join(' + ')} = ${String(left)}`,
      childAnswer: pan.length > 0 ? `${pan.join(' + ')} = ${String(right)}` : 'فارغة',
      correctAnswer: String(left),
      isCorrect,
      attempts: 1,
    });
    const nextCorrect = isCorrect ? correct + 1 : correct;
    setCorrect(nextCorrect);
    const following = rounds[index + 1];
    if (!following) {
      sound('win');
      onComplete([
        {
          label: 'الإجابات الصحيحة',
          value: `${String(nextCorrect)} من ${String(rounds.length)}`,
        },
      ]);
      return;
    }
    sound('tap');
    setIndex(index + 1);
    setPan(following.start);
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item) => {
      update([...pan, Number(item.replace('b', ''))]);
    },
    onTap: (item) => {
      update([...pan, Number(item.replace('b', ''))]);
    },
  });

  if (!round) return null;
  const left = sum(round.left);
  const right = sum(pan);
  const angle = beamAngle(left, right);
  const showSums = level !== 'hard' || mode === 'training';

  return (
    <GameFrame
      scene="lab"
      place="مختبر الميزان"
      instruction="أضف مكعبات إلى كفتك حتى يتوازن الميزان."
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={[
        `الكفة الأخرى وزنها ${String(left)}.`,
        `تحتاج إلى ${String(Math.max(0, left - right))} أخرى.`,
      ]}
    >
      <div className={styles.lab}>
        <div
          className={styles.scale}
          aria-label={`الميزان: الكفة الأخرى ${String(left)}، كفتك ${String(right)}`}
          role="img"
        >
          <svg viewBox="0 0 400 260" className={styles.frameArt} aria-hidden="true">
            <path d="M170 250h60l-14-160h-32Z" fill="#64748b" />
            <rect x="120" y="244" width="160" height="12" rx="6" fill="#475569" />
            <g className={styles.beam} style={{ transform: `rotate(${String(angle)}deg)` }}>
              <rect x="40" y="82" width="320" height="12" rx="6" fill="#334155" />
              <circle cx="200" cy="88" r="12" fill="#f59e0b" />
            </g>
          </svg>
          <div className={styles.pans}>
            <div
              className={styles.panWrap}
              style={{ transform: `translateY(${String(-angle * 2.6)}px)` }}
            >
              <div className={cx(styles.pan, styles.fixedPan)}>
                {round.left.map((value, i) => (
                  <Block key={i} value={value} fixed />
                ))}
              </div>
              {showSums ? <span className={styles.total}>{left}</span> : null}
            </div>
            <div
              className={styles.panWrap}
              style={{ transform: `translateY(${String(angle * 2.6)}px)` }}
            >
              <div
                className={cx(kit.zone, styles.pan)}
                {...zoneProps('pan')}
                role="group"
                aria-label={`كفتك: ${pan.join(' و ') || 'فارغة'}`}
              >
                {pan.map((value, i) =>
                  i < round.start.length ? (
                    <Block key={i} value={value} fixed />
                  ) : (
                    <button
                      key={i}
                      type="button"
                      className={styles.panBlock}
                      aria-label={`أزل المكعب ${String(value)}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        update(pan.filter((_, j) => j !== i));
                      }}
                    >
                      <Block value={value} />
                    </button>
                  ),
                )}
              </div>
              {showSums ? <span className={styles.total}>{right}</span> : null}
            </div>
          </div>
        </div>
        <div className={styles.tray} role="group" aria-label="مكعبات الأعداد">
          {round.tray.map((value) => (
            <button
              key={value}
              type="button"
              className={cx(kit.tile, styles.trayBlock)}
              aria-label={`مكعب ${String(value)}`}
              {...itemProps(`b${String(value)}`)}
            >
              <Block value={value} />
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          <Button size="lg" onClick={submit}>
            تم
          </Button>
        </div>
      </div>
    </GameFrame>
  );
}
