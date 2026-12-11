import { useState } from 'react';
import { useCarry } from './useCarry';

export function Connections({ labels, age }: { labels: string[]; age: number | null }) {
  const pool = [
    ...new Set(labels.map((t) => t.trim()).filter((t) => t.length > 0 && t.length <= 20)),
  ];
  const [cards, setCards] = useState<string[]>([]);
  const [other, setOther] = useState<string[]>([]);
  const [picked, pick] = useState<string | null>(null);
  const [linked, setLinked] = useState<string[]>([]);
  const [message, say] = useState('');
  function shuffle(items: string[]) {
    const left = items.slice(),
      out: string[] = [];
    while (left.length) out.push(...left.splice(Math.floor(Math.random() * left.length), 1));
    return out;
  }
  function start() {
    const years = age ?? 2;
    const next = shuffle(pool).slice(0, years < 4 ? 2 : years < 6 ? 3 : years < 8 ? 4 : 5);
    const right = shuffle(next);
    if (right.every((t, i) => t === next[i])) right.reverse();
    setCards(next);
    setOther(right);
    pick(null);
    setLinked([]);
    say('');
  }
  function connect(a: string, b: string) {
    if (linked.includes(a) || linked.includes(b)) return;
    if (a !== b) {
      say('جرّب ثانية، ابحث عن نفس الشكل في الجهة الأخرى');
      pick(a);
      return;
    }
    setLinked([...linked, a]);
    pick(null);
    say('أحسنت! وصلنا بطاقتين متطابقتين');
  }
  const carry = useCarry(connect);
  if (pool.length < 2) return null;
  if (!cards.length)
    return (
      <button type="button" className="es-extra" onClick={start}>
        🪢 جسور الكلمات · تدريب بلا حفظ
      </button>
    );
  const done = linked.length === cards.length;
  const y = (i: number) => (100 * (i + 0.5)) / cards.length;
  return (
    <section className="es-link" aria-label="جسور الكلمات">
      <h3>صل كل بطاقة بتوأمها</h3>
      <p>اسحب من اليمين إلى اليسار أو المس البطاقتين</p>
      <progress aria-label="الجسور المكتملة" max={cards.length} value={linked.length} />
      <div className="es-pairs" {...carry}>
        <div>
          {cards.map((t) => (
            <button
              type="button"
              key={t}
              data-piece={t}
              aria-pressed={picked === t}
              disabled={linked.includes(t)}
              onClick={() => {
                pick(t);
                say('اختر توأمها على اليسار');
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {linked.map((t, i) => {
            const a = String(y(cards.indexOf(t))),
              b = String(y(other.indexOf(t)));
            return (
              <path
                key={t}
                d={'M100 ' + a + ' C46 ' + a + ' 54 ' + b + ' 0 ' + b}
                stroke={['#157d73', '#b55235', '#7552ad', '#2466a3', '#995387'][i]}
                strokeWidth="6"
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            );
          })}
        </svg>
        <div>
          {other.map((t) => (
            <button
              type="button"
              key={t}
              data-dock={t}
              disabled={linked.includes(t)}
              onClick={() => {
                if (picked) connect(picked, t);
                else say('ابدأ ببطاقة من اليمين');
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <p role="status">{done ? '🎉 بنيت كل الجسور!' : message}</p>
      {done && (
        <button type="button" onClick={start}>
          جولة جديدة
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          setCards([]);
        }}
      >
        إغلاق
      </button>
    </section>
  );
}
