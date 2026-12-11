import { useMemo, useState } from 'react';

import { Art } from '@/components/games/learning/kit/art';
import { ConnectBoard, type ConnectLink } from '@/components/games/learning/kit/ConnectBoard';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { connectRounds } from './connectRounds';

import styles from '@/components/games/learning/kit/kit.module.css';

/** Letter ↔ word/picture: draw a line (or tap twice) from each letter to its picture. */
export function LetterConnect({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => connectRounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [links, setLinks] = useState<ConnectLink[]>([]);
  const [rejected, setRejected] = useState<ConnectLink | null>(null);
  const [wrong, setWrong] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const pairs = rounds[round] ?? [];
  const orders = useMemo(() => rounds.map((entry) => shuffle(entry, random)), [rounds, random]);
  const order = orders[round] ?? [];

  const start = pairs.map((pair) => ({
    id: pair.letter,
    label: `الحرف ${pair.name}`,
    content: <span className={styles.bigLetter}>{pair.letter}</span>,
  }));
  // Medium/hard: the picture alone (the child names it); easy: picture and word.
  const end = order.map((pair) => ({
    id: pair.letter,
    label: `صورة ${pair.word.word}`,
    content: (
      <>
        <Art id={pair.word.art} size="3.25rem" />
        {level === 'easy' ? <span className={styles.tileLabel}>{pair.word.word}</span> : null}
      </>
    ),
  }));

  const connect = (from: string, to: string) => {
    if (links.some((link) => link.from === from || link.to === to)) return;
    const correct = from === to;
    if (!correct && mode === 'training') {
      sound('wrong');
      setWrong(wrong + 1);
      setRejected({ from, to });
      window.setTimeout(() => {
        setRejected(null);
      }, 700);
      const pair = pairs.find((item) => item.letter === to);
      setFeedback({
        tone: 'try',
        text: pair ? `«${pair.word.word}» تبدأ بحرف آخر. جرّب مرة أخرى.` : 'جرّب مرة أخرى.',
      });
      return;
    }
    if (!correct) setWrong(wrong + 1);
    sound('tap');
    const next = [...links, { from, to }];
    setLinks(next);
    setFeedback(mode === 'training' ? { tone: 'good', text: 'توصيلة صحيحة!' } : null);
    if (next.length < pairs.length) return;
    window.setTimeout(() => {
      sound('win');
      if (round + 1 < rounds.length) {
        setRound(round + 1);
        setLinks([]);
        setFeedback({ tone: 'good', text: 'أحسنت! جولة جديدة.' });
        return;
      }
      const total = rounds.reduce((sum, item) => sum + item.length, 0);
      onComplete([
        {
          label: 'توصيلات صحيحة',
          value: outOf(total - (mode === 'assessment' ? wrong : 0), total),
        },
        { label: 'محاولات غير صحيحة', value: String(wrong) },
      ]);
    }, 650);
  };

  return (
    <GameFrame
      scene="school"
      place="خيوط الحروف"
      instruction="صِل كل حرف بالصورة التي يبدأ اسمها به."
      speech={`صِل كل حرف بالصورة التي يبدأ اسمها به. ${pairs.map((pair) => pair.word.word).join('، ')}`}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={[
        'قل اسم الصورة بصوت عالٍ، واسمع أول صوت فيها.',
        'انظر إلى عدد النقاط ومكانها في الحرف.',
      ]}
      feedback={feedback}
    >
      <ConnectBoard
        key={round}
        start={start}
        end={end}
        links={links}
        rejected={rejected}
        onConnect={connect}
        label="لوحة توصيل الحروف بالصور"
        tone={mode === 'assessment' ? 'neutral' : 'success'}
      />
    </GameFrame>
  );
}
