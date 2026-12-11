import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import {
  PICTURE_WORDS,
  TOPIC_LABELS,
  type PictureWord,
  type WordTopic,
} from '@/components/games/learning/content/words';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback, type Scene } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './WordPicture.module.css';

const COUNT: Record<Difficulty, number> = { easy: 3, medium: 5, hard: 5 };
const TOPIC_SCENE: Record<WordTopic, Scene> = {
  school: 'school',
  home: 'home',
  food: 'market',
  vehicles: 'city',
  clothes: 'home',
  nature: 'garden',
  kitchen: 'restaurant',
};

function rounds(
  level: Difficulty,
  random: () => number,
): { topic: WordTopic; words: PictureWord[] }[] {
  const topics = (Object.keys(TOPIC_LABELS) as WordTopic[]).filter(
    (topic) => PICTURE_WORDS.filter((w) => w.topic === topic).length >= COUNT[level],
  );
  return pick(topics, 2, random).map((topic) => ({
    topic,
    words: pick(
      PICTURE_WORDS.filter((w) => w.topic === topic && (level !== 'easy' || w.letters.length <= 4)),
      COUNT[level],
      random,
    ),
  }));
}

/** Word cards: read each word and drop it on its picture in the scene. */
export function WordPicture({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const list = useMemo(() => rounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [bounce, setBounce] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = list[round];
  const cards = useMemo(() => (current ? shuffle(current.words, random) : []), [current, random]);

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (!current || Object.values(placed).includes(item) || placed[zone]) return;
      const correct = item === zone;
      if (!correct) setMistakes(mistakes + 1);
      if (!correct && mode === 'training') {
        sound('wrong');
        setBounce(item);
        window.setTimeout(() => {
          setBounce(null);
        }, 400);
        setFeedback({ tone: 'try', text: `اقرأ الكلمة «${item}» مرة أخرى وابحث عن صورتها.` });
        return;
      }
      sound('tap');
      const next = { ...placed, [zone]: item };
      setPlaced(next);
      setFeedback(mode === 'training' ? { tone: 'good', text: `صحيح! ${item}` } : null);
      if (Object.keys(next).length < current.words.length) return;
      window.setTimeout(() => {
        sound('win');
        setPlaced({});
        setFeedback(null);
        if (round + 1 < list.length) {
          setRound(round + 1);
          return;
        }
        const total = list.reduce((sum, entry) => sum + entry.words.length, 0);
        const wrong = mistakes + (correct ? 0 : 1);
        onComplete([
          { label: 'كلمات قُرئت ووُضعت', value: String(total) },
          {
            label: mode === 'assessment' ? 'مطابقات صحيحة' : 'محاولات غير صحيحة',
            value: mode === 'assessment' ? outOf(total - wrong, total) : String(wrong),
          },
        ]);
      }, 800);
    },
  });

  if (!current) return null;

  return (
    <GameFrame
      scene={TOPIC_SCENE[current.topic]}
      place={TOPIC_LABELS[current.topic]}
      instruction="اقرأ الكلمة وضعها على صورتها."
      step={{ current: round + 1, total: list.length }}
      mode={mode}
      hints={[
        'اقرأ الحرف الأول من الكلمة، ثم ابحث عن صورة يبدأ اسمها به.',
        'المس الكلمة ثم المس الصورة.',
      ]}
      feedback={feedback}
    >
      <div className={styles.scene}>
        <ul className={styles.pictures} aria-label="الصور">
          {current.words.map((word) => (
            <li key={word.word}>
              <button
                type="button"
                className={cx(kit.zone, styles.picture, placed[word.word] && kit.zoneFilled)}
                aria-label={placed[word.word] ? `صورة: ${word.word}` : 'صورة بلا كلمة'}
                {...zoneProps(word.word)}
              >
                <Art id={word.art} size="4.5rem" />
                <span className={styles.label}>{placed[word.word] ?? '…'}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.cards} role="group" aria-label="بطاقات الكلمات">
          {cards.map((word) =>
            Object.values(placed).includes(word.word) ? null : (
              <button
                key={word.word}
                type="button"
                className={cx(kit.tile, styles.card, bounce === word.word && kit.shake)}
                aria-label={`بطاقة: ${word.word}`}
                {...itemProps(word.word)}
              >
                {word.word}
              </button>
            ),
          )}
        </div>
      </div>
    </GameFrame>
  );
}
