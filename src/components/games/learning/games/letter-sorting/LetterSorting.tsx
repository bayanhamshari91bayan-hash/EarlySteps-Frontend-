import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { letterByChar } from '@/components/games/learning/content/letters';
import {
  PICTURE_WORDS,
  wordsStartingWith,
  type PictureWord,
} from '@/components/games/learning/content/words';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './LetterSorting.module.css';

const BASKETS: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };
const PER_BASKET = 3;

interface SortRound {
  letters: string[];
  items: PictureWord[];
}

function sortRounds(level: Difficulty, random: () => number): SortRound[] {
  const rich = [...new Set(PICTURE_WORDS.map((item) => item.first))].filter(
    (char) => wordsStartingWith(char).length >= PER_BASKET,
  );
  const rounds: SortRound[] = [];
  const used = new Set<string>();
  for (let r = 0; r < 2; r += 1) {
    const letters = pick(
      rich.filter((char) => !used.has(char)),
      BASKETS[level],
      random,
    );
    letters.forEach((char) => used.add(char));
    const items = shuffle(
      letters.flatMap((char) => pick(wordsStartingWith(char), PER_BASKET, random)),
      random,
    );
    rounds.push({ letters, items });
  }
  return rounds;
}

/** Sort pictures into baskets by their first letter (drag, or tap the picture then the basket). */
export function LetterSorting({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => sortRounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [bounce, setBounce] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = rounds[round];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (!current) return;
      const word = current.items.find((entry) => entry.word === item);
      if (!word || placed[item]) return;
      const correct = word.first === zone;
      if (!correct) setMistakes(mistakes + 1);
      if (!correct && mode === 'training') {
        sound('wrong');
        setBounce(item);
        window.setTimeout(() => {
          setBounce(null);
        }, 400);
        setFeedback({ tone: 'try', text: `«${word.word}» لا تبدأ بحرف ${zone}. قلها بصوت عالٍ.` });
        return;
      }
      sound('tap');
      const next = { ...placed, [item]: zone };
      setPlaced(next);
      setFeedback(
        mode === 'training'
          ? { tone: 'good', text: `نعم! «${word.word}» تبدأ بحرف ${zone}.` }
          : null,
      );
      if (Object.keys(next).length < current.items.length) return;
      window.setTimeout(() => {
        sound('win');
        setPlaced({});
        setFeedback(null);
        if (round + 1 < rounds.length) {
          setRound(round + 1);
          return;
        }
        const total = rounds.reduce((sum, entry) => sum + entry.items.length, 0);
        onComplete([
          { label: 'صور فُرزت', value: String(total) },
          { label: 'محاولات غير صحيحة', value: String(mistakes + (correct ? 0 : 1)) },
          ...(mode === 'assessment'
            ? [{ label: 'فرز صحيح', value: outOf(total - mistakes - (correct ? 0 : 1), total) }]
            : []),
        ]);
      }, 700);
    },
  });

  if (!current) return null;
  const waiting = current.items.filter((item) => !placed[item.word]);

  return (
    <GameFrame
      scene="home"
      place="غرفة الترتيب"
      instruction="ضع كل صورة في سلة الحرف الذي يبدأ به اسمها."
      speech={`ضع كل صورة في سلة الحرف الذي يبدأ به اسمها: ${current.letters.join('، ')}`}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={[
        'قل اسم الصورة ببطء: ما أول صوت تسمعه؟',
        'المس الصورة ثم المس السلة إن كان السحب صعبًا.',
      ]}
      feedback={feedback}
    >
      <div className={styles.room}>
        <ul className={styles.shelf} aria-label="الصور">
          {waiting.map((item) => (
            <li key={item.word}>
              <button
                type="button"
                className={cx(kit.tile, styles.item, bounce === item.word && kit.shake)}
                aria-label={item.word}
                {...itemProps(item.word)}
              >
                <Art id={item.art} className={kit.tileArt} />
                {level === 'easy' ? <span className={kit.tileLabel}>{item.word}</span> : null}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.baskets}>
          {current.letters.map((char) => {
            const inside = current.items.filter((item) => placed[item.word] === char);
            return (
              <button
                key={char}
                type="button"
                className={cx(kit.zone, styles.basket)}
                aria-label={`سلة حرف ${letterByChar(char)?.name ?? char}: ${String(inside.length)} صور`}
                {...zoneProps(char)}
              >
                <span className={styles.basketLetter} aria-hidden="true">
                  {char}
                </span>
                <span className={styles.basketItems} aria-hidden="true">
                  {inside.map((item) => (
                    <Art key={item.word} id={item.art} size="2.5rem" />
                  ))}
                </span>
                <svg
                  className={styles.weave}
                  viewBox="0 0 200 40"
                  aria-hidden="true"
                  preserveAspectRatio="none"
                >
                  <path d="M0 10h200M0 22h200M0 34h200" stroke="#b7793f" strokeWidth="5" />
                </svg>
              </button>
            );
          })}
        </div>
      </div>
    </GameFrame>
  );
}
