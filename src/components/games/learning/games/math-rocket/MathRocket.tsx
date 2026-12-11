import { Delete, Rocket } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { rocketProblems } from './problems';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './MathRocket.module.css';

const PARTS = ['جسم الصاروخ', 'الرأس', 'الأجنحة', 'النافذة', 'الوقود'];
const KEY_LABELS: Record<string, string> = { back: 'احذف', ok: 'تأكيد' };

function RocketArt({ parts, launched }: { parts: number; launched: boolean }) {
  return (
    <svg
      viewBox="0 0 120 220"
      className={cx(styles.rocket, launched && styles.launch)}
      aria-hidden="true"
    >
      {parts >= 5 ? (
        <path d="M46 176 Q60 214 74 176Z" fill="#fb923c" className={styles.flame} />
      ) : null}
      {parts >= 1 ? (
        <rect
          x="38"
          y="70"
          width="44"
          height="106"
          rx="10"
          fill="#e2e8f0"
          stroke="#334155"
          strokeWidth="3"
        />
      ) : (
        <rect
          x="38"
          y="70"
          width="44"
          height="106"
          rx="10"
          fill="none"
          stroke="#94a3b8"
          strokeDasharray="6 6"
          strokeWidth="2"
        />
      )}
      {parts >= 2 ? (
        <path d="M38 74 Q60 10 82 74Z" fill="#ef4444" stroke="#334155" strokeWidth="3" />
      ) : (
        <path
          d="M38 74 Q60 10 82 74Z"
          fill="none"
          stroke="#94a3b8"
          strokeDasharray="6 6"
          strokeWidth="2"
        />
      )}
      {parts >= 3 ? (
        <>
          <path d="M38 140 L16 176 L38 170Z" fill="#6366f1" stroke="#334155" strokeWidth="3" />
          <path d="M82 140 L104 176 L82 170Z" fill="#6366f1" stroke="#334155" strokeWidth="3" />
        </>
      ) : null}
      {parts >= 4 ? (
        <circle cx="60" cy="104" r="12" fill="#7dd3fc" stroke="#334155" strokeWidth="3" />
      ) : null}
    </svg>
  );
}

/** Math rocket: solve each problem on the big number pad; every answer adds a rocket part. */
export function MathRocket({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const problems = useMemo(() => rocketProblems(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [parts, setParts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [launched, setLaunched] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const problem = problems[index];
  const ready = index >= problems.length;

  const submit = () => {
    if (!problem || input === '') return;
    const ok = Number(input) === problem.answer;
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      setInput('');
      setFeedback({ tone: 'try', text: 'ليس هذا الناتج. احسب مرة أخرى بهدوء.' });
      return;
    }
    sound(ok ? 'correct' : 'tap');
    setCorrect(correct + (ok ? 1 : 0));
    if (!ok) setMistakes(mistakes + 1);
    setParts(parts + 1);
    setFeedback(
      ok
        ? { tone: 'good', text: `أُضيف ${PARTS[parts] ?? 'جزء'}!` }
        : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    setInput('');
    setIndex(index + 1);
  };

  const press = (key: string) => {
    if (ready) return;
    if (key === 'back') setInput(input.slice(0, -1));
    else if (input.length < 3) setInput(input + key);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (/^[0-9]$/.test(event.key)) press(event.key);
      if (event.key === 'Backspace') press('back');
      if (event.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  });

  const launch = () => {
    sound('win');
    setLaunched(true);
    window.setTimeout(() => {
      onComplete([
        { label: 'مسائل محلولة', value: outOf(correct, problems.length) },
        { label: 'إجابات غير صحيحة', value: String(mistakes) },
      ]);
    }, 1600);
  };

  return (
    <GameFrame
      scene="space"
      place="محطة الصاروخ"
      instruction={ready ? 'الصاروخ جاهز! اضغط زر الإطلاق.' : 'حل المسألة لتضيف جزءًا إلى الصاروخ.'}
      speech={
        problem
          ? problem.text
              .replace('×', 'ضرب')
              .replace('÷', 'قسمة')
              .replace('−', 'ناقص')
              .replace('+', 'زائد')
          : 'الصاروخ جاهز'
      }
      step={{ current: Math.min(index + 1, problems.length), total: problems.length }}
      mode={mode}
      hints={['استعمل أصابعك أو ارسم نقاطًا لتحسب.', 'الجمع يزيد العدد، والطرح ينقصه.']}
      feedback={feedback}
    >
      <div className={styles.station}>
        <div className={styles.pad}>
          {problem ? (
            <>
              <p className={styles.problem} dir="ltr">
                <span>{problem.text}</span> = <span className={styles.answer}>{input || '?'}</span>
              </p>
              <div className={styles.keys} role="group" aria-label="لوحة الأرقام" dir="ltr">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={cx(kit.tile, styles.key, key === 'ok' && styles.ok)}
                    aria-label={KEY_LABELS[key] ?? key}
                    onClick={() => {
                      if (key === 'ok') submit();
                      else press(key);
                    }}
                    disabled={key === 'ok' && input === ''}
                  >
                    {key === 'back' ? <Delete aria-hidden="true" /> : null}
                    {key === 'ok' ? '✓' : null}
                    {key !== 'back' && key !== 'ok' ? key : null}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              type="button"
              className={cx(kit.primary, styles.launchButton)}
              onClick={launch}
              disabled={launched}
            >
              <Rocket aria-hidden="true" />
              أطلق الصاروخ
            </button>
          )}
        </div>
        <div className={styles.bay}>
          <RocketArt parts={parts} launched={launched} />
          <ol className={styles.checklist} aria-label="أجزاء الصاروخ">
            {PARTS.map((part, i) => (
              <li key={part} data-done={i < parts || undefined}>
                <span aria-hidden="true">{i < parts ? '✓' : '○'}</span>
                {part}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </GameFrame>
  );
}
