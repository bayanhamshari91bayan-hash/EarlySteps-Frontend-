import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ARABIC_LETTERS, LETTER_POOLS } from '@/components/games/learning/content/letters';
import { ColoringBoard } from '@/components/games/learning/kit/ColoringBoard';
import { percent } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { LetterCard } from '@/components/games/learning/kit/LetterCard';
import { Meter } from '@/components/games/learning/kit/Meter';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import styles from '@/components/games/learning/kit/kit.module.css';

const ROUNDS = { easy: 3, medium: 4, hard: 4 } as const;
/** Colouring needed before «انتهيت» (training gives a gentle nudge below it). */
const TARGET = { easy: 0.5, medium: 0.65, hard: 0.7 } as const;

/** Letter colouring: real brush colouring inside the hollow letter, clipped to its shape. */
export function LetterColoring({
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
  const [coverage, setCoverage] = useState(0);
  const [results, setResults] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const letter = letters[round];
  if (!letter) return null;
  const target = TARGET[level];

  const finish = () => {
    if (coverage < target && mode === 'training') {
      setFeedback({ tone: 'try', text: 'لوّن أكثر قليلًا حتى يمتلئ الحرف.' });
      return;
    }
    sound('correct');
    const next = [...results, coverage];
    setResults(next);
    setFeedback(null);
    if (round + 1 >= letters.length) {
      const mean = next.reduce((sum, value) => sum + value, 0) / next.length;
      onComplete([
        { label: 'حروف لُوّنت', value: String(next.length) },
        { label: 'متوسط تغطية التلوين', value: percent(mean) },
      ]);
      return;
    }
    setCoverage(0);
    setRound(round + 1);
  };

  return (
    <GameFrame
      scene="studio"
      place="مرسم الحروف"
      instruction={`لوّن حرف ${letter.name} من الداخل.`}
      step={{ current: round + 1, total: letters.length }}
      mode={mode}
      hints={['اختر لونًا ثم حرّك إصبعك داخل الحرف.', 'استخدم الفرشاة العريضة لتلوّن أسرع.']}
      feedback={feedback}
    >
      <div className={styles.split}>
        <ColoringBoard
          key={letter.id}
          glyph={letter.char}
          label={`حرف ${letter.name} مفرّغ للتلوين`}
          onCoverage={setCoverage}
        />
        <div className={styles.toolbar} style={{ flexDirection: 'column' }}>
          <LetterCard letter={letter} />
          <Meter label="نسبة التلوين" value={coverage} />
          <button type="button" className={styles.primary} onClick={finish}>
            <CheckCircle2 aria-hidden="true" />
            انتهيت من التلوين
          </button>
        </div>
      </div>
    </GameFrame>
  );
}
