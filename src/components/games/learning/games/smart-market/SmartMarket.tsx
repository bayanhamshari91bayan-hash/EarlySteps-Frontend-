import { CheckCircle2, ShoppingCart, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { COINS, PRODUCTS, sameCart, shoppingTasks, sum, total } from './market';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './SmartMarket.module.css';

type Phase = 'shop' | 'pay' | 'change';

const PHASE_TEXT: Record<Phase, string> = {
  shop: 'ضع في العربة ما في القائمة.',
  pay: 'ادفع ثمن المشتريات عند الصندوق.',
  change: 'خذ الباقي الصحيح.',
};

function Coin({ value }: { value: number }) {
  return (
    <span className={cx(styles.coin, value >= 10 && styles.note)} aria-hidden="true">
      {value}
    </span>
  );
}

/** Smart market: fill the cart from the shopping list, pay at the checkout, count the change. */
export function SmartMarket({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const tasks = useMemo(() => shoppingTasks(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('shop');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paid, setPaid] = useState<number[]>([]);
  const [change, setChange] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [exact, setExact] = useState(0);
  const [taskMistakes, setTaskMistakes] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const task = tasks[index];

  const miss = (text: string) => {
    sound('wrong');
    setMistakes(mistakes + 1);
    setTaskMistakes(taskMistakes + 1);
    setFeedback({
      tone: mode === 'training' ? 'try' : 'info',
      text: mode === 'training' ? text : 'حاول مرة أخرى.',
    });
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (zone === 'cart' && item.startsWith('p:')) {
        const id = item.slice(2);
        sound('tap');
        setCart((value) => ({ ...value, [id]: (value[id] ?? 0) + 1 }));
        return;
      }
      if (zone === 'counter' && item.startsWith('c:')) {
        sound('tap');
        setPaid((value) => [...value, Number(item.slice(2))]);
        return;
      }
      if (zone === 'change' && item.startsWith('c:')) {
        sound('tap');
        setChange((value) => [...value, Number(item.slice(2))]);
      }
    },
  });

  if (!task) return null;
  const cost = total(task.list);

  const nextTask = () => {
    sound('win');
    const nextExact = exact + (taskMistakes === 0 ? 1 : 0);
    setExact(nextExact);
    setTaskMistakes(0);
    setCart({});
    setPaid([]);
    setChange([]);
    setPhase('shop');
    setFeedback({ tone: 'good', text: 'أحسنت! أنهيت التسوّق.' });
    if (index + 1 < tasks.length) {
      setIndex(index + 1);
      return;
    }
    onComplete([
      { label: 'مهام تسوّق', value: String(tasks.length) },
      { label: 'مهام بلا أخطاء', value: outOf(nextExact, tasks.length) },
      { label: 'أخطاء حسابية', value: String(mistakes) },
    ]);
  };

  const toCheckout = () => {
    if (!sameCart(cart, task.list)) {
      miss('العربة لا تطابق القائمة. قارن كل غرض وعدده.');
      return;
    }
    sound('correct');
    setFeedback(null);
    setPhase('pay');
  };

  const pay = () => {
    if (task.note) {
      setFeedback({ tone: 'info', text: `دفعت ${String(task.note)}. كم الباقي؟` });
      setPhase('change');
      return;
    }
    const amount = sum(paid);
    if (amount !== cost) {
      miss(
        amount < cost
          ? 'المبلغ أقل من ثمن المشتريات. اجمع الأسعار مرة أخرى.'
          : 'المبلغ أكثر من ثمن المشتريات.',
      );
      return;
    }
    nextTask();
  };

  const takeChange = () => {
    if (!task.note) return;
    if (sum(change) !== task.note - cost) {
      miss('الباقي غير صحيح. اطرح ثمن المشتريات من المبلغ المدفوع.');
      return;
    }
    nextTask();
  };

  let payLabel = 'خذ الباقي';
  if (phase === 'pay') payLabel = task.note ? `ادفع ${String(task.note)}` : 'ادفع';

  const hints =
    phase === 'shop'
      ? ['اسحب كل غرض في القائمة إلى العربة.', 'انتبه إلى العدد المطلوب من كل غرض.']
      : [
          `اجمع الأسعار: ${Object.entries(task.list)
            .map(
              ([id, qty]) =>
                `${String(qty)} × ${String(PRODUCTS.find((p) => p.id === id)?.price ?? 0)}`,
            )
            .join(' + ')}`,
          task.note ? `الباقي = ${String(task.note)} − المجموع` : 'ابدأ بالقطع الكبيرة ثم الصغيرة.',
        ];

  return (
    <GameFrame
      scene="market"
      place="السوق الذكي"
      instruction={PHASE_TEXT[phase]}
      step={{ current: index + 1, total: tasks.length }}
      mode={mode}
      hints={hints}
      feedback={feedback}
    >
      <div className={styles.market}>
        <aside className={styles.list} aria-label="قائمة التسوّق">
          <h3>قائمة التسوّق</h3>
          <ul>
            {Object.entries(task.list).map(([id, qty]) => {
              const product = PRODUCTS.find((p) => p.id === id);
              const done = (cart[id] ?? 0) === qty;
              return (
                <li key={id}>
                  <span aria-hidden="true">{done ? '✓' : '○'}</span>
                  {`${String(qty)} ${product?.name ?? ''}`}
                </li>
              );
            })}
          </ul>
          {task.note ? (
            <p className={styles.wallet}>{`معك: ${String(task.note)} دينارًا`}</p>
          ) : null}
        </aside>
        {phase === 'shop' ? (
          <>
            <ul className={styles.shelves} aria-label="الرفوف">
              {PRODUCTS.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    className={cx(kit.tile, styles.product)}
                    aria-label={`${product.name}، السعر ${String(product.price)}`}
                    {...itemProps(`p:${product.id}`)}
                  >
                    <Art id={product.art} size="3rem" />
                    <span className={styles.name}>{product.name}</span>
                    <span className={styles.price}>{product.price}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div
              className={cx(kit.zone, styles.cart)}
              {...zoneProps('cart')}
              role="region"
              aria-label="العربة"
            >
              <ShoppingCart aria-hidden="true" className={styles.cartIcon} />
              <ul className={styles.cartItems}>
                {Object.entries(cart).map(([id, qty]) => {
                  const product = PRODUCTS.find((p) => p.id === id);
                  return product ? (
                    <li key={id}>
                      <Art id={product.art} size="2rem" />
                      <span>{`${product.name} × ${String(qty)}`}</span>
                      <button
                        type="button"
                        className={kit.tool}
                        aria-label={`أزل ${product.name}`}
                        onClick={() => {
                          setCart((value) => {
                            const count = value[id] ?? 0;
                            if (count > 1) return { ...value, [id]: count - 1 };
                            return Object.fromEntries(
                              Object.entries(value).filter(([key]) => key !== id),
                            );
                          });
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </li>
                  ) : null;
                })}
              </ul>
              {Object.keys(cart).length === 0 ? (
                <span className={kit.note}>اسحب الأغراض إلى العربة</span>
              ) : null}
            </div>
            <button
              type="button"
              className={kit.primary}
              onClick={toCheckout}
              disabled={Object.keys(cart).length === 0}
            >
              <CheckCircle2 aria-hidden="true" />
              إلى الصندوق
            </button>
          </>
        ) : (
          <>
            <div className={styles.purse} role="group" aria-label="القطع النقدية">
              {COINS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={cx(kit.tile, styles.coinButton)}
                  aria-label={`قطعة ${String(value)}`}
                  {...itemProps(`c:${String(value)}`)}
                >
                  <Coin value={value} />
                </button>
              ))}
            </div>
            {phase === 'pay' ? (
              <div
                className={cx(kit.zone, styles.counter)}
                {...zoneProps('counter')}
                role="region"
                aria-label={`الصندوق: دفعت ${String(sum(paid))}`}
              >
                <strong>صندوق الدفع</strong>
                <span className={styles.coins}>
                  {task.note ? (
                    <Coin value={task.note} />
                  ) : (
                    paid.map((value, i) => <Coin key={i} value={value} />)
                  )}
                </span>
                {task.note ? null : <span>{`دفعت: ${String(sum(paid))}`}</span>}
                {paid.length > 0 ? (
                  <button
                    type="button"
                    className={kit.tool}
                    onClick={() => {
                      setPaid(paid.slice(0, -1));
                    }}
                  >
                    استرجع آخر قطعة
                  </button>
                ) : null}
              </div>
            ) : (
              <div
                className={cx(kit.zone, styles.counter)}
                {...zoneProps('change')}
                role="region"
                aria-label={`الباقي: ${String(sum(change))}`}
              >
                <strong>درج الباقي</strong>
                <span className={styles.coins}>
                  {change.map((value, i) => (
                    <Coin key={i} value={value} />
                  ))}
                </span>
                {change.length > 0 ? (
                  <button
                    type="button"
                    className={kit.tool}
                    onClick={() => {
                      setChange(change.slice(0, -1));
                    }}
                  >
                    استرجع آخر قطعة
                  </button>
                ) : null}
              </div>
            )}
            <button
              type="button"
              className={kit.primary}
              onClick={phase === 'pay' ? pay : takeChange}
              disabled={phase === 'pay' ? !task.note && paid.length === 0 : change.length === 0}
            >
              <CheckCircle2 aria-hidden="true" />
              {payLabel}
            </button>
          </>
        )}
      </div>
    </GameFrame>
  );
}
