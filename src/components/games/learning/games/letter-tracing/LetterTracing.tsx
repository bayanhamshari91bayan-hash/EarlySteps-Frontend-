import { ArrowLeft, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ARABIC_LETTERS, LETTER_POOLS } from '@/components/games/learning/content/letters';
import { percent } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { LetterCard } from '@/components/games/learning/kit/LetterCard';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { summarizeTrace, type TraceSummary } from '@/components/games/learning/kit/traceSummary';
import { TracingBoard } from '@/components/games/learning/kit/TracingBoard';
import type { LearningGameProps } from '@/components/games/learning/types';

import styles from '@/components/games/learning/kit/kit.module.css';

const ROUNDS = { easy: 3, medium: 4, hard: 5 } as const;

/** Letter tracing on real handwriting paths with progressive help in training mode. */
export function LetterTracing({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const letters = useMemo(() => {
    const pool = ARABIC_LETTERS.filter((letter) =>
      (LETTER_POOLS[level] as readonly string[]).includes(letter.char),
    );
    return pick(pool, ROUNDS[level], random);
  }, [level, random]);
  const [round, setRound] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState<TraceSummary | null>(null);
  const [results, setResults] = useState<TraceSummary[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [demo, setDemo] = useState(0);
  const sound = useGameSound();
  const letter = letters[round];
  if (!letter) return null;

  const next = () => {
    if (!done) return;
    const all = [...results, done];
    setResults(all);
    setDone(null);
    setFeedback(null);
    if (round + 1 >= letters.length) {
      const accuracy = all.reduce((sum, r) => sum + r.accuracy, 0) / all.length;
      onComplete([
        { label: 'حروف تتبّعها', value: String(all.length) },
        { label: 'دقة تتبّع المسار', value: percent(accuracy) },
        { label: 'عدد المحاولات', value: String(all.reduce((sum, r) => sum + r.tries, 0)) },
      ]);
      return;
    }
    setRound(round + 1);
  };

  return (
    <GameFrame
      scene="school"
      place="صف الكتابة"
      instruction={`اكتب حرف ${letter.name}: ابدأ من النقطة الخضراء واتبع الأسهم.`}
      step={{ current: round + 1, total: letters.length }}
      mode={mode}
      hints={[
        'شاهد القلم البرتقالي كيف يكتب الحرف.',
        'ارسم ببطء فوق النقاط، ثم ضع النقاط في الدوائر.',
      ]}
      onHint={() => {
        setDemo((value) => value + 1);
      }}
      feedback={feedback}
    >
      <div className={styles.split}>
        <TracingBoard
          key={`${letter.id}-${String(attempt)}`}
          glyph={letter.glyph}
          label={`مسار كتابة حرف ${letter.name}`}
          level={level}
          mode={mode}
          demoRequest={demo}
          onMessage={(tone, text) => {
            if (tone === 'good') sound('correct');
            setFeedback({ tone, text });
          }}
          onDone={(outcomes) => {
            sound('win');
            const summary = summarizeTrace(outcomes);
            setDone(summary);
            setFeedback({
              tone: 'good',
              text: `أحسنت! كتبت حرف ${letter.name}. دقة التتبّع ${percent(summary.accuracy)}.`,
            });
          }}
        />
        <div className={styles.boardColumn}>
          <LetterCard letter={letter} />
          {done ? (
            <div className={styles.toolbar}>
              <button
                type="button"
                className={styles.tool}
                onClick={() => {
                  setDone(null);
                  setFeedback(null);
                  setAttempt(attempt + 1);
                }}
              >
                <RotateCcw aria-hidden="true" />
                أعد كتابة الحرف
              </button>
              <button type="button" className={styles.primary} onClick={next}>
                {round + 1 >= letters.length ? 'إنهاء' : 'الحرف التالي'}
                <ArrowLeft aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </GameFrame>
  );
}
