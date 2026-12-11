import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './FractionPizza.module.css';

interface Order {
  num: number;
  den: number;
  words: string;
}

const ORDERS: Record<Difficulty, readonly Order[]> = {
  easy: [
    { num: 1, den: 2, words: 'نصف بيتزا' },
    { num: 1, den: 4, words: 'ربع بيتزا' },
  ],
  medium: [
    { num: 1, den: 2, words: 'نصف بيتزا' },
    { num: 1, den: 4, words: 'ربع بيتزا' },
    { num: 3, den: 4, words: 'ثلاثة أرباع البيتزا' },
    { num: 2, den: 4, words: 'ربعين من البيتزا' },
    { num: 1, den: 3, words: 'ثلث بيتزا' },
  ],
  hard: [
    { num: 2, den: 3, words: 'ثلثي البيتزا' },
    { num: 3, den: 4, words: 'ثلاثة أرباع البيتزا' },
    { num: 3, den: 8, words: 'ثلاثة أثمان البيتزا' },
    { num: 5, den: 6, words: 'خمسة أسداس البيتزا' },
    { num: 1, den: 2, words: 'نصف بيتزا (قسّمها ثماني قطع)' },
  ],
};
const CUTS: Record<Difficulty, readonly number[]> = {
  easy: [2, 4],
  medium: [2, 3, 4],
  hard: [2, 3, 4, 6, 8],
};
const CUSTOMERS = ['سلمى', 'يوسف', 'ليلى', 'عمر', 'مريم'];

function slicePath(index: number, count: number, r = 90, cx0 = 100, cy0 = 100): string {
  const a0 = (index / count) * Math.PI * 2 - Math.PI / 2;
  const a1 = ((index + 1) / count) * Math.PI * 2 - Math.PI / 2;
  const x0 = cx0 + r * Math.cos(a0);
  const y0 = cy0 + r * Math.sin(a0);
  const x1 = cx0 + r * Math.cos(a1);
  const y1 = cy0 + r * Math.sin(a1);
  const large = count === 1 ? 1 : 0;
  return `M${String(cx0)} ${String(cy0)} L${x0.toFixed(1)} ${y0.toFixed(1)} A${String(r)} ${String(r)} 0 ${String(large)} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
}

/** Fraction restaurant: cut the pizza into equal parts, choose the slices of the order, serve it. */
export function FractionPizza({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const orders = useMemo(() => pick(ORDERS[level], 4, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [cuts, setCuts] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [served, setServed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const order = orders[index];
  if (!order) return null;

  const serve = () => {
    if (!cuts) return;
    const ok = chosen.length * order.den === order.num * cuts;
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      setFeedback({
        tone: 'try',
        text: `أخذت ${String(chosen.length)} من ${String(cuts)} قطع. الطلب ${order.words}: ${String(order.num)} من ${String(order.den)}.`,
      });
      return;
    }
    sound(ok ? 'correct' : 'tap');
    const nextServed = served + (ok ? 1 : 0);
    setServed(nextServed);
    if (!ok) setMistakes(mistakes + 1);
    setLocked(true);
    setFeedback(
      ok
        ? { tone: 'good', text: `شكرًا! هذا ${order.words}.` }
        : { tone: 'info', text: 'تم تقديم الطلب.' },
    );
    window.setTimeout(() => {
      setLocked(false);
      setCuts(null);
      setChosen([]);
      setFeedback(null);
      if (index + 1 < orders.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      onComplete([
        { label: 'طلبات صحيحة', value: outOf(nextServed, orders.length) },
        { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
      ]);
    }, 1300);
  };

  return (
    <GameFrame
      scene="restaurant"
      place="مطعم الكسور"
      instruction={cuts ? 'المس القطع التي سترسلها للزبون.' : 'قسّم البيتزا إلى قطع متساوية.'}
      speech={`${CUSTOMERS[index % CUSTOMERS.length] ?? ''} تريد ${order.words}`}
      step={{ current: index + 1, total: orders.length }}
      mode={mode}
      hints={[
        `المقام ${String(order.den)}: قسّم البيتزا ${String(order.den)} قطع.`,
        `ثم خذ ${String(order.num)} منها.`,
      ]}
      feedback={feedback}
    >
      <div className={styles.restaurant}>
        <div className={styles.customer}>
          <span className={styles.avatar} aria-hidden="true">
            {(CUSTOMERS[index % CUSTOMERS.length] ?? 'ز').slice(0, 1)}
          </span>
          <p className={styles.bubble}>
            {`${CUSTOMERS[index % CUSTOMERS.length] ?? ''}: أريد ${order.words}`}
            <span
              className={styles.fraction}
              dir="ltr"
              role="img"
              aria-label={`${String(order.num)} من ${String(order.den)}`}
            >
              <span>{order.num}</span>
              <span>{order.den}</span>
            </span>
          </p>
        </div>
        <div className={styles.kitchen}>
          <svg
            viewBox="0 0 200 200"
            className={styles.pizza}
            role="group"
            aria-label={cuts ? `بيتزا مقسّمة ${String(cuts)} قطع` : 'بيتزا كاملة'}
          >
            <circle cx="100" cy="100" r="96" fill="#f59e0b" />
            {cuts ? (
              Array.from({ length: cuts }, (_, i) => {
                const selected = chosen.includes(i);
                const mid = ((i + 0.5) / cuts) * Math.PI * 2 - Math.PI / 2;
                const offset = selected ? 12 : 0;
                return (
                  <g
                    key={i}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    aria-label={`القطعة ${String(i + 1)}${selected ? ' (مختارة)' : ''}`}
                    className={styles.slice}
                    transform={`translate(${(Math.cos(mid) * offset).toFixed(1)} ${(Math.sin(mid) * offset).toFixed(1)})`}
                    onClick={() => {
                      if (locked) return;
                      sound('tap');
                      setChosen(selected ? chosen.filter((n) => n !== i) : [...chosen, i]);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return;
                      event.preventDefault();
                      if (!locked)
                        setChosen(selected ? chosen.filter((n) => n !== i) : [...chosen, i]);
                    }}
                  >
                    <path
                      d={slicePath(i, cuts)}
                      fill={selected ? '#fb923c' : '#fde68a'}
                      stroke="#b45309"
                      strokeWidth="3"
                    />
                    <circle
                      cx={100 + Math.cos(mid) * 52}
                      cy={100 + Math.sin(mid) * 52}
                      r="7"
                      fill="#dc2626"
                    />
                    {selected ? (
                      <text
                        x={100 + Math.cos(mid) * 30}
                        y={100 + Math.sin(mid) * 30 + 5}
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="900"
                        fill="#451a03"
                      >
                        ✓
                      </text>
                    ) : null}
                  </g>
                );
              })
            ) : (
              <>
                <circle cx="100" cy="100" r="88" fill="#fde68a" />
                {[
                  [70, 70],
                  [130, 80],
                  [90, 130],
                  [140, 135],
                  [60, 120],
                ].map(([x, y]) => (
                  <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="8" fill="#dc2626" />
                ))}
              </>
            )}
          </svg>
          <div className={styles.controls}>
            <div className={kit.toolbar} role="group" aria-label="عدد القطع">
              {CUTS[level].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={cx(kit.tool, styles.cut)}
                  aria-pressed={cuts === n}
                  disabled={locked}
                  onClick={() => {
                    sound('tap');
                    setCuts(n);
                    setChosen([]);
                  }}
                >
                  {`${String(n)} قطع`}
                </button>
              ))}
            </div>
            {cuts ? (
              <p className={kit.note}>{`اخترت ${String(chosen.length)} من ${String(cuts)} قطع`}</p>
            ) : null}
            <button
              type="button"
              className={kit.primary}
              onClick={serve}
              disabled={!cuts || chosen.length === 0 || locked}
            >
              <CheckCircle2 aria-hidden="true" />
              قدّم الطلب
            </button>
          </div>
        </div>
      </div>
    </GameFrame>
  );
}
