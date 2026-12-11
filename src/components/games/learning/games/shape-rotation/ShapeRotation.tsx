import { CheckCircle2, FlipHorizontal2, RotateCcw, RotateCw } from 'lucide-react';
import { useMemo, useState } from 'react';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { orient, rotationRounds, sameShape, type Cell } from './polyomino';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './ShapeRotation.module.css';

const UNIT = 26;

function Blocks({
  cells,
  fill,
  className,
}: {
  cells: readonly Cell[];
  fill: string;
  className?: string;
}) {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const maxX = Math.max(...cells.map(([x]) => x));
  const maxY = Math.max(...cells.map(([, y]) => y));
  const offX = 70 - ((maxX - minX + 1) * UNIT) / 2;
  const offY = 70 - ((maxY - minY + 1) * UNIT) / 2;
  return (
    <g className={className}>
      {cells.map(([x, y]) => (
        <rect
          key={`${String(x)}-${String(y)}`}
          x={offX + (x - minX) * UNIT}
          y={offY + (y - minY) * UNIT}
          width={UNIT}
          height={UNIT}
          rx="4"
          fill={fill}
          stroke="#1e293b"
          strokeWidth="2.5"
        />
      ))}
    </g>
  );
}

/** Shape rotation: turn (and at the advanced level flip) the piece until it matches the shadow. */
export function ShapeRotation({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => rotationRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [angle, setAngle] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];
  if (!round) return null;

  const turns = Math.round(angle / 90);
  const current = orient(round.piece.cells, { turns, flipped });
  const target = orient(round.piece.cells, round.target);

  const turn = (direction: 1 | -1) => {
    if (locked) return;
    sound('tap');
    setMoves(moves + 1);
    // Mirrored, a clockwise turn on screen is a counter-clockwise turn of the original piece.
    setAngle(angle + (flipped ? -direction : direction) * 90);
  };

  const check = () => {
    const ok = sameShape(current, target);
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      setFeedback({
        tone: 'try',
        text:
          level === 'hard'
            ? 'لم يطابق بعد. جرّب التدوير، وربما تحتاج إلى القلب.'
            : 'لم يطابق بعد. دوّر الشكل مرة أخرى.',
      });
      return;
    }
    sound(ok ? 'correct' : 'tap');
    const nextCorrect = correct + (ok ? 1 : 0);
    setCorrect(nextCorrect);
    if (!ok) setMistakes(mistakes + 1);
    setLocked(true);
    setFeedback(
      ok ? { tone: 'good', text: 'تطابق تمامًا!' } : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      setAngle(0);
      setFlipped(false);
      if (index + 1 < rounds.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      onComplete([
        { label: 'أشكال مطابقة', value: outOf(nextCorrect, rounds.length) },
        { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        { label: 'حركات التدوير والقلب', value: String(moves) },
      ]);
    }, 1200);
  };

  return (
    <GameFrame
      scene="geometry"
      place="دوّار الأشكال"
      instruction={
        level === 'hard' ? 'دوّر الشكل أو اقلبه حتى يطابق الظل.' : 'دوّر الشكل حتى يطابق الظل.'
      }
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={[
        'انظر إلى الجزء البارز من الشكل وأين يقع في الظل.',
        round.target.flipped ? 'هذا الظل يحتاج إلى قلب.' : 'هذا الظل يحتاج إلى تدوير فقط.',
      ]}
      feedback={feedback}
    >
      <div className={styles.stage}>
        <figure className={styles.panel}>
          <svg viewBox="0 0 140 140" className={styles.svg} role="img" aria-label="الظل الهدف">
            <Blocks cells={target} fill="#334155" />
          </svg>
          <figcaption>الظل</figcaption>
        </figure>
        <figure className={styles.panel}>
          <svg viewBox="0 0 140 140" className={styles.svg} role="img" aria-label="شكلك">
            <g
              className={styles.spin}
              style={{ transform: `scaleX(${flipped ? -1 : 1}) rotate(${String(angle)}deg)` }}
            >
              <Blocks cells={round.piece.cells} fill={round.piece.fill} />
            </g>
          </svg>
          <figcaption>شكلك</figcaption>
        </figure>
      </div>
      <div className={kit.row}>
        <button
          type="button"
          className={kit.tool}
          onClick={() => {
            turn(-1);
          }}
          disabled={locked}
          aria-label="دوّر عكس عقارب الساعة"
        >
          <RotateCcw aria-hidden="true" />
          <span className={kit.toolText}>دوّر يسارًا</span>
        </button>
        <button
          type="button"
          className={kit.tool}
          onClick={() => {
            turn(1);
          }}
          disabled={locked}
          aria-label="دوّر مع عقارب الساعة"
        >
          <RotateCw aria-hidden="true" />
          <span className={kit.toolText}>دوّر يمينًا</span>
        </button>
        {level === 'hard' ? (
          <button
            type="button"
            className={kit.tool}
            disabled={locked}
            aria-pressed={flipped}
            onClick={() => {
              sound('tap');
              setMoves(moves + 1);
              setFlipped(!flipped);
            }}
          >
            <FlipHorizontal2 aria-hidden="true" />
            <span className={kit.toolText}>اقلب</span>
          </button>
        ) : null}
        <button type="button" className={kit.primary} onClick={check} disabled={locked}>
          <CheckCircle2 aria-hidden="true" />
          طابق
        </button>
      </div>
    </GameFrame>
  );
}
