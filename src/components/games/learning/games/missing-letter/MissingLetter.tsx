import { useMemo, useRef, useState } from 'react';

import { cx } from '@/utils/classNames';

import { splitAroundGap } from '@/components/games/learning/content/shaping';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { useRoundLog } from '@/components/games/shared/roundLog';
import { missingRounds, type GapPosition } from './rounds';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './MissingLetter.module.css';

const POSITION_WORDS: Record<GapPosition, string> = {
  start: 'في أول الكلمة',
  middle: 'في وسط الكلمة',
  end: 'في آخر الكلمة',
};

/** Missing letter: drag the right letter card into the gap of a correctly shaped word. */
export function MissingLetter({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => missingRounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [solved, setSolved] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [roundMistakes, setRoundMistakes] = useState(0);
  const [wrongTile, setWrongTile] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = rounds[round];
  const recordRound = useRoundLog();
  // The letters the child tried in this round, in order (saved for the specialist, 2026-12-11).
  const tried = useRef<string[]>([]);

  const advance = (correct: boolean) => {
    if (current) {
      recordRound({
        prompt: `الحرف الناقص في كلمة «${current.word.word}»`,
        childAnswer: tried.current.join('، '),
        correctAnswer: current.answer,
        isCorrect: correct && tried.current.length === 1,
        attempts: tried.current.length,
      });
    }
    tried.current = [];
    const first = correct && roundMistakes === 0 ? firstTry + 1 : firstTry;
    setFirstTry(first);
    window.setTimeout(() => {
      setSolved(false);
      setRoundMistakes(0);
      setFeedback(null);
      if (round + 1 < rounds.length) {
        setRound(round + 1);
        return;
      }
      onComplete([
        { label: 'كلمات مكتملة', value: String(rounds.length) },
        { label: 'صحيحة من أول محاولة', value: outOf(first, rounds.length) },
        { label: 'محاولات غير صحيحة', value: String(mistakes + (correct ? 0 : 1)) },
      ]);
    }, 1100);
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item) => {
      if (!current || solved) return;
      tried.current = [...tried.current, item];
      if (item === current.answer) {
        sound('correct');
        setSolved(true);
        setFeedback({ tone: 'good', text: `أحسنت! ${current.word.word}` });
        advance(true);
        return;
      }
      setMistakes(mistakes + 1);
      setRoundMistakes(roundMistakes + 1);
      if (mode === 'assessment') {
        setSolved(true);
        setFeedback({ tone: 'info', text: 'تم تسجيل الإجابة.' });
        advance(false);
        return;
      }
      sound('wrong');
      setWrongTile(item);
      window.setTimeout(() => {
        setWrongTile(null);
      }, 400);
      setFeedback({ tone: 'try', text: 'هذا الحرف لا يكمل الكلمة. اقرأها مرة أخرى.' });
    },
  });

  if (!current) return null;
  const { before, after } = splitAroundGap(current.word.letters, current.index);

  return (
    <GameFrame
      scene="library"
      place="المكتبة"
      instruction={`ما الحرف الناقص ${POSITION_WORDS[current.position]}؟`}
      speech={`ما الحرف الناقص في كلمة ${current.word.word}؟`}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={[
        `انظر إلى الصورة: إنها «${current.word.word}».`,
        'قل الكلمة ببطء واسمع الصوت الناقص.',
      ]}
      feedback={feedback}
    >
      <div className={styles.board}>
        <div className={styles.picture}>
          <Art id={current.word.art} label={current.word.word} size="7rem" />
        </div>
        <p
          className={styles.word}
          dir="rtl"
          aria-label={solved ? current.word.word : 'كلمة ينقصها حرف'}
        >
          {solved ? (
            <span className={kit.pop}>{current.word.word}</span>
          ) : (
            <>
              <span>{before}</span>
              <button
                type="button"
                className={cx(kit.zone, styles.gap)}
                aria-label="مكان الحرف الناقص"
                {...zoneProps('gap')}
              >
                ؟
              </button>
              <span>{after}</span>
            </>
          )}
        </p>
        <div className={styles.cards} role="group" aria-label="بطاقات الحروف">
          {current.options.map((option) => (
            <button
              key={option}
              type="button"
              className={cx(kit.tile, styles.card, wrongTile === option && kit.shake)}
              aria-label={`الحرف ${option}`}
              {...itemProps(option, solved)}
            >
              <span className={kit.bigLetter}>{option}</span>
            </button>
          ))}
        </div>
      </div>
    </GameFrame>
  );
}
