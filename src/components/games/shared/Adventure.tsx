import { ServerImage } from '@/components/shared/ServerImage';
import { mediaKeys } from '@/services/media/localMedia';
import { useEffect, useRef, useState } from 'react';
import styles from './Adventure.module.css';

export function Guide({ instruction, stars = 0 }: { instruction: string; stars?: number }) {
  const [error, setError] = useState(false);
  const active = useRef(false);
  useEffect(
    () => () => {
      if (active.current) window.speechSynthesis.cancel();
    },
    [instruction],
  );
  function listen() {
    try {
      const synth = window.speechSynthesis;
      const voice = synth.getVoices().find((v) => v.localService && /^ar(-|$)/i.test(v.lang));
      if (!voice) {
        setError(true);
        return;
      }
      synth.cancel();
      const speech = new SpeechSynthesisUtterance(instruction);
      speech.voice = voice;
      speech.lang = voice.lang;
      speech.rate = 0.85;
      speech.onerror = (e) => {
        if (!['canceled', 'interrupted'].includes(e.error)) setError(true);
      };
      active.current = true;
      setError(false);
      synth.speak(speech);
    } catch {
      setError(true);
    }
  }
  return (
    <div dir="rtl" data-guide="" className={styles.guide}>
      <svg aria-hidden="true" width="64" height="64" viewBox="0 0 80 80">
        <path
          fill="#ffcd48"
          stroke="#98500c"
          strokeWidth="2"
          strokeLinejoin="round"
          d="M40 4 52 25 76 30 59 49 62 73 40 63 18 73 21 49 4 30 28 25Z"
        />
        <g fill="#332654">
          <circle cx="31" cy="38" r="3" />
          <circle cx="49" cy="38" r="3" />
        </g>
        <path
          d="M34 46Q40 54 46 46"
          fill="none"
          stroke="#332654"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M23 44h5m24 0h5" stroke="#ed7770" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <strong>{stars > 0 ? 'نجوم المشاركة ⭐ ' + stars.toString() : 'هيا نلعب معًا!'}</strong>
      <button type="button" onClick={listen}>
        🔊 اسمع التعليمات
      </button>
      <button
        type="button"
        aria-label="إيقاف الصوت"
        onClick={() => {
          if (active.current) window.speechSynthesis.cancel();
        }}
      >
        ■
      </button>
      {error && (
        <small role="status">
          الصوت العربي المحلي غير متاح الآن. يمكنك قراءة التعليمات على الشاشة.
        </small>
      )}
    </div>
  );
}

export function Trail({
  ids,
  options,
  change,
  disabled = false,
}: {
  ids: string[];
  options: readonly { id: string; text: string | null; imageUrl?: string | null }[];
  change: (ids: string[]) => void;
  disabled?: boolean;
}) {
  if (!ids.length) return null;
  return (
    <div className={styles.board} dir="rtl">
      <strong>ترتيبي · اضغط على عنصر لتحريكه خطوة إلى البداية</strong>
      <div className={styles.row}>
        {ids.map((id, i) => (
          <button
            type="button"
            key={id}
            disabled={disabled || !i}
            onClick={() => {
              const next = ids.slice();
              next.splice(i, 1);
              next.splice(i - 1, 0, id);
              change(next);
            }}
          >
            <ServerImage
              path={options.find((o) => o.id === id)?.imageUrl ?? null}
              mediaKey={mediaKeys.option(id)}
              alt=""
              className={styles.thumb}
            />
            {i + 1} ·{' '}
            {options.find((o) => o.id === id && o.text)?.text ??
              'صورة ' + String(options.findIndex((o) => o.id === id) + 1)}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          change(ids.slice(0, -1));
        }}
      >
        تراجع عن الأخير
      </button>
    </div>
  );
}

function mix(items: string[]) {
  const pool = items.slice(),
    result: string[] = [];
  while (pool.length) result.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  return result;
}

// Independent recall exercise. Never interprets option order as a server answer key.
export function Recall({ labels, age }: { labels: string[]; age: number | null }) {
  const years = age ?? 2;
  const length = years < 4 ? 1 : years < 6 ? 2 : years < 8 ? 3 : 5;
  const [round, setRound] = useState<{ cards: string[]; target: string[] } | null>(null);
  const [step, setStep] = useState(-1);
  const [hint, setHint] = useState('');
  const pool = [...new Set(labels.map((s) => s.trim()).filter(Boolean))];
  if (pool.length < 2) return null;
  function start() {
    const cards = mix(pool).slice(0, length + 1);
    setRound({ cards, target: mix(cards).slice(0, length) });
    setStep(-1);
    setHint('');
  }
  if (!round)
    return (
      <button type="button" className={styles.launch} onClick={start}>
        ⭐ تحدّي الذاكرة الإضافي · تدريب بلا حفظ
      </button>
    );
  const { cards, target } = round;
  const done = step === target.length;
  const instruction = done
    ? 'أحسنت! أكملت المسار'
    : step < 0
      ? 'تذكّر البطاقات بالترتيب'
      : 'اختر البطاقات بنفس الترتيب';
  return (
    <section className={styles.board} dir="rtl" aria-label="تحدّي الذاكرة">
      <Guide instruction={instruction} stars={Math.max(step, 0)} />
      <h3 aria-live="polite">{instruction}</h3>
      {(step < 0 || years < 4 || done) && (
        <ol className={styles.row}>
          {target.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      )}
      {step < 0 ? (
        <button
          type="button"
          onClick={() => {
            setStep(0);
          }}
        >
          أنا جاهز
        </button>
      ) : done ? (
        <button type="button" onClick={start}>
          جولة جديدة
        </button>
      ) : (
        <>
          <div className={styles.row}>
            {cards.map((c) => (
              <button
                type="button"
                key={c}
                disabled={target.slice(0, step).includes(c)}
                onClick={() => {
                  if (c === target[step]) {
                    setStep(step + 1);
                    setHint(step + 1 === target.length ? '' : 'رائع! تذكّرت البطاقة.');
                  } else setHint('جرّب مرة أخرى. ابحث عن البطاقة رقم ' + String(step + 1));
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <p role="status">{hint}</p>
          <button
            type="button"
            onClick={() => {
              setStep(-1);
              setHint('');
            }}
          >
            أرني الترتيب مجددًا
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => {
          setRound(null);
        }}
      >
        إغلاق التحدّي
      </button>
    </section>
  );
}
