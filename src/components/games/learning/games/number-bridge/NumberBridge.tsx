import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { bridgeRounds } from './bridge';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './NumberBridge.module.css';

/** Number bridge: drop the right numbered planks into the gaps; then the truck crosses. */
export function NumberBridge({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => bridgeRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [usedPieces, setUsedPieces] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [clean, setClean] = useState(0);
  const [roundMistakes, setRoundMistakes] = useState(0);
  const [crossing, setCrossing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];
  const gaps = round ? round.planks.flatMap((plank, i) => (plank === null ? [i] : [])) : [];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (!round || crossing) return;
      const pieceIndex = Number(item.replace('piece-', ''));
      const plankIndex = Number(zone.replace('gap-', ''));
      const value = round.pieces[pieceIndex];
      const gapOrder = gaps.indexOf(plankIndex);
      if (value === undefined || gapOrder < 0 || filled[plankIndex]) return;
      const ok = round.answers[gapOrder] === value;
      if (!ok) {
        setMistakes(mistakes + 1);
        setRoundMistakes(roundMistakes + 1);
        if (mode === 'training') {
          sound('wrong');
          setFeedback({ tone: 'try', text: `هذه القطعة لا تناسب. القاعدة: ${round.rule}.` });
          return;
        }
      }
      sound('tap');
      const next = { ...filled, [plankIndex]: value };
      setFilled(next);
      setUsedPieces([...usedPieces, pieceIndex]);
      setFeedback(null);
      if (Object.keys(next).length < gaps.length) return;
      setCrossing(true);
      sound('win');
      setFeedback({ tone: 'good', text: 'اكتمل الجسر! الحافلة تعبر.' });
      const nextClean = clean + (roundMistakes === 0 && ok ? 1 : 0);
      setClean(nextClean);
      window.setTimeout(() => {
        setCrossing(false);
        setFilled({});
        setUsedPieces([]);
        setRoundMistakes(0);
        setFeedback(null);
        if (index + 1 < rounds.length) {
          setIndex(index + 1);
          return;
        }
        onComplete([
          { label: 'جسور بُنيت', value: String(rounds.length) },
          { label: 'جسور بلا أخطاء', value: outOf(nextClean, rounds.length) },
          { label: 'قطع غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        ]);
      }, 2200);
    },
  });

  if (!round) return null;

  return (
    <GameFrame
      scene="construction"
      place="موقع بناء الجسر"
      instruction="أكمل الجسر بالقطع الصحيحة لتعبر الحافلة."
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={[`القاعدة: ${round.rule}.`, 'انظر إلى العددين قبل الفراغ وبعده.']}
      feedback={feedback}
    >
      <div className={styles.site}>
        <div className={styles.river}>
          <div className={cx(styles.truck, crossing && styles.truckGo)} aria-hidden="true">
            <Art id="bus" size="4rem" />
          </div>
          <ol className={styles.bridge} aria-label="الجسر">
            {round.planks.map((plank, i) => (
              <li key={i}>
                {plank === null ? (
                  <button
                    type="button"
                    className={cx(kit.zone, styles.plank, styles.gap, filled[i] && styles.placed)}
                    aria-label={filled[i] ? `قطعة ${filled[i] ?? ''}` : 'فراغ في الجسر'}
                    {...zoneProps(`gap-${String(i)}`)}
                  >
                    {filled[i] ?? '؟'}
                  </button>
                ) : (
                  <span className={styles.plank}>{plank}</span>
                )}
              </li>
            ))}
          </ol>
          <svg
            className={styles.water}
            viewBox="0 0 400 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 20 Q25 8 50 20 T100 20 T150 20 T200 20 T250 20 T300 20 T350 20 T400 20 V40 H0Z"
              fill="#38bdf8"
            />
          </svg>
        </div>
        <div className={styles.pieces} role="group" aria-label="قطع الجسر">
          {round.pieces.map((piece, i) =>
            usedPieces.includes(i) ? null : (
              <button
                key={`${piece}-${String(i)}`}
                type="button"
                className={cx(kit.tile, styles.piece)}
                aria-label={`قطعة ${piece}`}
                {...itemProps(`piece-${String(i)}`, crossing)}
              >
                {piece}
              </button>
            ),
          )}
        </div>
      </div>
    </GameFrame>
  );
}
