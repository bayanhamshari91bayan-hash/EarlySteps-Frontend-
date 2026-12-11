import { CheckCircle2, RotateCcw, ThumbsUp } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import { ARABIC_LETTERS, LETTER_POOLS } from '@/components/games/learning/content/letters';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { LetterCard } from '@/components/games/learning/kit/LetterCard';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import {
  WritingBoard,
  type ReferenceMode,
  type WritingBoardHandle,
} from '@/components/games/learning/kit/WritingBoard';
import type { LearningGameProps } from '@/components/games/learning/types';

import styles from '@/components/games/learning/kit/kit.module.css';

/** The help is removed step by step: write over the model, next to it, then from memory. */
const STAGES: Record<LearningGameProps['level'], readonly ReferenceMode[]> = {
  easy: ['overlay', 'beside'],
  medium: ['overlay', 'beside', 'none'],
  hard: ['beside', 'none'],
};
const LETTERS = { easy: 2, medium: 3, hard: 3 } as const;
const STAGE_TEXT: Record<ReferenceMode, string> = {
  overlay: 'اكتب فوق الحرف الباهت.',
  beside: 'انظر إلى النموذج واكتب الحرف على السطر.',
  none: 'اكتب الحرف من ذاكرتك.',
};

/**
 * Free handwriting with fading help. The child (with an adult) compares the attempt with the model
 * — the app does not claim to recognise handwriting automatically.
 */
export function FreeWriting({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const letters = useMemo(() => {
    const pool = ARABIC_LETTERS.filter((letter) =>
      (LETTER_POOLS[level] as readonly string[]).includes(letter.char),
    );
    return pick(pool, LETTERS[level], random);
  }, [level, random]);
  const stages = STAGES[level];
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState(0);
  const [ink, setInk] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [retries, setRetries] = useState(0);
  const [review, setReview] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const board = useRef<WritingBoardHandle>(null);
  const sound = useGameSound();
  const letter = letters[round];
  const reference = stages[stage];
  if (!letter || !reference) return null;
  const totalSteps = letters.length * stages.length;
  const currentStep = round * stages.length + stage + 1;

  const submit = () => {
    if (ink === 0) {
      setFeedback({ tone: 'try', text: 'اكتب الحرف أولًا على السطر.' });
      return;
    }
    setAttempts(attempts + 1);
    setReview(board.current?.snapshot() ?? '');
    setFeedback({ tone: 'info', text: 'قارن حرفك بالنموذج.' });
  };

  const accept = () => {
    sound('correct');
    setReview(null);
    setInk(0);
    setFeedback({ tone: 'good', text: 'أحسنت! ننتقل إلى الخطوة التالية.' });
    if (stage + 1 < stages.length) {
      setStage(stage + 1);
      return;
    }
    if (round + 1 < letters.length) {
      setRound(round + 1);
      setStage(0);
      return;
    }
    onComplete([
      { label: 'حروف كُتبت', value: String(letters.length) },
      { label: 'مراحل أُنجزت', value: String(totalSteps) },
      { label: 'محاولات الكتابة', value: String(attempts) },
      { label: 'إعادات بطلب الطفل', value: String(retries) },
    ]);
  };

  return (
    <GameFrame
      scene="school"
      place="لوح الكتابة"
      instruction={`حرف ${letter.name}: ${STAGE_TEXT[reference]}`}
      step={{ current: currentStep, total: totalSteps }}
      mode={mode}
      hints={['ابدأ الكتابة من اليمين.', 'اجعل الحرف يجلس على الخط الأزرق.']}
      feedback={feedback}
    >
      <div className={styles.split}>
        {review === null ? (
          <WritingBoard
            key={`${letter.id}-${reference}-${String(attempts)}`}
            ref={board}
            glyph={letter.char}
            reference={reference}
            label={`لوح كتابة حرف ${letter.name}`}
            onInk={setInk}
          />
        ) : (
          <div className={styles.boardColumn}>
            <div className={styles.row} aria-label="المقارنة">
              <figure className={styles.zone}>
                {review ? (
                  <img src={review} alt="كتابتي" width={180} height={180} />
                ) : (
                  <span className={styles.note}>كتابتي</span>
                )}
                <figcaption>كتابتي</figcaption>
              </figure>
              <figure className={styles.zone}>
                <span className={styles.bigLetter} style={{ fontSize: '7rem' }} aria-hidden="true">
                  {letter.char}
                </span>
                <figcaption>النموذج</figcaption>
              </figure>
            </div>
            <p className={styles.note}>هل يشبه حرفك النموذج في شكله واتجاهه وجلوسه على السطر؟</p>
            <div className={styles.toolbar}>
              <button type="button" className={styles.primary} onClick={accept}>
                <ThumbsUp aria-hidden="true" />
                يشبهه، التالي
              </button>
              <button
                type="button"
                className={styles.tool}
                onClick={() => {
                  setRetries(retries + 1);
                  setReview(null);
                  setInk(0);
                  setFeedback(null);
                }}
              >
                <RotateCcw aria-hidden="true" />
                سأكتبه مرة أخرى
              </button>
            </div>
          </div>
        )}
        <div className={styles.boardColumn}>
          {reference === 'none' ? null : <LetterCard letter={letter} compact />}
          {review === null ? (
            <button type="button" className={styles.primary} onClick={submit}>
              <CheckCircle2 aria-hidden="true" />
              انتهيت
            </button>
          ) : null}
        </div>
      </div>
    </GameFrame>
  );
}
