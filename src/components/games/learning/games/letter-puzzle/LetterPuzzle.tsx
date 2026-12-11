import { CheckCircle2, CircleDot, Minus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import {
  BODIES,
  BODY_NAMES,
  DOT_SPOTS,
  isBuilt,
  puzzleAdvice,
  puzzleRounds,
  type BodyId,
  type DotSide,
} from './pieces';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './LetterPuzzle.module.css';

const NO_DOTS: Record<DotSide, number> = { above: 0, below: 0 };
const DOT_PIECE = 'dot';

function BodyArt({ body, faint = false }: { body: BodyId; faint?: boolean }) {
  return (
    <>
      {BODIES[body].map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke={faint ? '#c7d2fe' : '#4338ca'}
          strokeWidth={faint ? 4 : 6}
          strokeDasharray={faint ? '2 3' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </>
  );
}

/** Letter workshop: drag a body onto the blueprint, add dots above or below, then check. */
export function LetterPuzzle({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => puzzleRounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [body, setBody] = useState<BodyId | null>(null);
  const [dots, setDots] = useState<Record<DotSide, number>>(NO_DOTS);
  const [tries, setTries] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [roundTries, setRoundTries] = useState(0);
  const [built, setBuilt] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = rounds[round];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (built) return;
      sound('tap');
      if (item === DOT_PIECE && (zone === 'above' || zone === 'below')) {
        setDots((value) => ({ ...value, [zone]: Math.min(3, value[zone] + 1) }));
        return;
      }
      if (item !== DOT_PIECE && zone === 'blueprint') setBody(item as BodyId);
    },
  });

  if (!current) return null;
  const { target } = current;
  const spots = body ? DOT_SPOTS[body] : null;

  const check = () => {
    const ok = isBuilt(target, body, dots);
    setTries(tries + 1);
    setRoundTries(roundTries + 1);
    if (ok) {
      sound('correct');
      if (roundTries === 0) setFirstTry(firstTry + 1);
      setBuilt(true);
      setFeedback({ tone: 'good', text: `أحسنت! بنيت حرف ${target.name}: ${target.char}` });
      return;
    }
    sound('wrong');
    setFeedback(
      mode === 'training'
        ? { tone: 'try', text: puzzleAdvice(target, body, dots) }
        : { tone: 'info', text: 'تم تسجيل المحاولة.' },
    );
    if (mode === 'assessment') setBuilt(true);
  };

  const next = () => {
    setBuilt(false);
    setBody(null);
    setDots(NO_DOTS);
    setRoundTries(0);
    setFeedback(null);
    if (round + 1 < rounds.length) {
      setRound(round + 1);
      return;
    }
    onComplete([
      { label: 'حروف بُنيت', value: String(rounds.length) },
      { label: 'صحيحة من أول محاولة', value: outOf(firstTry, rounds.length) },
      { label: 'عدد المحاولات', value: String(tries) },
    ]);
  };

  const prompt =
    level === 'hard' ? `ابنِ حرف ${target.name}.` : `ابنِ حرف ${target.name}  «${target.char}»`;

  return (
    <GameFrame
      scene="workshop"
      place="ورشة تركيب الحروف"
      instruction={prompt}
      speech={`ابنِ حرف ${target.name}`}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={[
        'ابدأ بالجسم: أي جسم يشبه هذا الحرف؟',
        `حرف ${target.name} ${target.dots.above + target.dots.below === 0 ? 'بلا نقاط' : 'له نقاط، انتبه هل هي فوق أم تحت.'}`,
      ]}
      feedback={feedback}
    >
      <div className={styles.workshop}>
        <div className={styles.bench}>
          <button
            type="button"
            className={cx(kit.zone, styles.blueprint, body && kit.zoneFilled)}
            {...zoneProps('blueprint')}
            disabled={built}
            aria-label={body ? `لوح التركيب: ${BODY_NAMES[body]}` : 'لوح التركيب: فارغ'}
          >
            <svg viewBox="0 0 100 100" className={styles.blueprintArt} aria-hidden="true">
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M10 0H0V10" fill="none" stroke="#bfdbfe" strokeWidth="0.4" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid)" />
              <line x1="6" x2="94" y1="64" y2="64" stroke="#93c5fd" strokeWidth="0.8" />
              {level === 'easy' && !body ? <BodyArt body={target.body} faint /> : null}
              {body ? <BodyArt body={body} /> : null}
              {spots
                ? (['above', 'below'] as const).flatMap((side) =>
                    Array.from({ length: dots[side] }, (_, i) => {
                      const spot = spots[side][i] ?? spots[side][0];
                      return spot ? (
                        <circle
                          key={`${side}-${String(i)}`}
                          cx={spot.x + (spots[side][i] ? 0 : i * 6)}
                          cy={spot.y}
                          r="4.2"
                          fill="#0f172a"
                        />
                      ) : null;
                    }),
                  )
                : null}
            </svg>
            {body ? null : <span className={kit.note}>اسحب الجسم إلى هنا</span>}
          </button>
          <div className={styles.dotZones}>
            {(['above', 'below'] as const).map((side) => (
              <div key={side} className={styles.dotZone}>
                <button
                  type="button"
                  className={cx(kit.zone, styles.dotTarget)}
                  {...zoneProps(side)}
                  disabled={built || !body}
                  aria-label={`${side === 'above' ? 'نقاط فوق الحرف' : 'نقاط تحت الحرف'}: ${String(dots[side])}`}
                >
                  <span>{side === 'above' ? 'فوق' : 'تحت'}</span>
                  <span className={styles.dotCount} aria-hidden="true">
                    {Array.from({ length: dots[side] }, (_, i) => (
                      <CircleDot key={i} />
                    ))}
                  </span>
                </button>
                <button
                  type="button"
                  className={kit.tool}
                  disabled={built || dots[side] === 0}
                  aria-label={`أزل نقطة من ${side === 'above' ? 'فوق' : 'تحت'}`}
                  onClick={() => {
                    setDots((value) => ({ ...value, [side]: value[side] - 1 }));
                  }}
                >
                  <Minus aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.tray} aria-label="القطع">
          {current.bodies.map((option) => (
            <button
              key={option}
              type="button"
              className={cx(kit.tile, styles.piece)}
              aria-label={BODY_NAMES[option]}
              {...itemProps(option, built)}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" className={styles.pieceArt}>
                <BodyArt body={option} />
              </svg>
            </button>
          ))}
          <button
            type="button"
            className={cx(kit.tile, styles.piece)}
            aria-label="نقطة: اسحبها فوق الحرف أو تحته"
            {...itemProps(DOT_PIECE, built || !body)}
          >
            <span className={styles.dotPiece} aria-hidden="true" />
            <span className={kit.tileLabel}>نقطة</span>
          </button>
        </div>
        <div className={kit.toolbar}>
          {built ? (
            <button type="button" className={kit.primary} onClick={next}>
              {round + 1 < rounds.length ? 'الحرف التالي' : 'إنهاء'}
            </button>
          ) : (
            <button type="button" className={kit.primary} onClick={check} disabled={!body}>
              <CheckCircle2 aria-hidden="true" />
              تحقّق من الحرف
            </button>
          )}
        </div>
      </div>
    </GameFrame>
  );
}
