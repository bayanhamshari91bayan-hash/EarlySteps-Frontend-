import { useMemo, useState } from 'react';

import type { Difficulty } from '@/components/games/real/types';
import { Art, type ArtId } from '@/components/games/learning/kit/art';
import { ConnectBoard, type ConnectLink } from '@/components/games/learning/kit/ConnectBoard';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import styles from './CountConnect.module.css';

const OBJECTS: readonly { art: ArtId; name: string }[] = [
  { art: 'pencil', name: 'أقلام' },
  { art: 'block', name: 'مكعبات' },
  { art: 'car', name: 'سيارات' },
  { art: 'book', name: 'كتب' },
  { art: 'ball', name: 'كرات' },
  { art: 'cup', name: 'أكواب' },
  { art: 'star', name: 'نجوم' },
  { art: 'key', name: 'مفاتيح' },
];
const PAIRS: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };
const MAX: Record<Difficulty, number> = { easy: 5, medium: 10, hard: 10 };

/** Count and connect: count each group of illustrated objects and draw a line to its number. */
export function CountConnect({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(
    () =>
      [0, 1].map(() => {
        const numbers = pick(
          Array.from({ length: MAX[level] }, (_, i) => i + 1),
          PAIRS[level],
          random,
        );
        const objects = pick(OBJECTS, numbers.length, random);
        return numbers.map((n, i) => ({
          n,
          object: objects[i] ?? { art: 'block', name: 'مكعبات' },
        }));
      }),
    [level, random],
  );
  const [round, setRound] = useState(0);
  const [links, setLinks] = useState<ConnectLink[]>([]);
  const [rejected, setRejected] = useState<ConnectLink | null>(null);
  const [wrong, setWrong] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const groups = rounds[round] ?? [];
  const numberOrders = useMemo(
    () =>
      rounds.map((entry) =>
        shuffle(
          entry.map((g) => g.n),
          random,
        ),
      ),
    [rounds, random],
  );
  const numbers = numberOrders[round] ?? [];

  const connect = (from: string, to: string) => {
    if (links.some((link) => link.from === from || link.to === to)) return;
    const ok = from === to;
    if (!ok) setWrong(wrong + 1);
    if (!ok && mode === 'training') {
      sound('wrong');
      setRejected({ from, to });
      window.setTimeout(() => {
        setRejected(null);
      }, 700);
      setFeedback({ tone: 'try', text: 'عدّ الأشياء مرة أخرى واحدًا واحدًا.' });
      return;
    }
    sound('tap');
    const next = [...links, { from, to }];
    setLinks(next);
    setFeedback(mode === 'training' ? { tone: 'good', text: `صحيح! ${from}` } : null);
    if (next.length < groups.length) return;
    window.setTimeout(() => {
      sound('win');
      setLinks([]);
      setFeedback(null);
      if (round + 1 < rounds.length) {
        setRound(round + 1);
        return;
      }
      const total = rounds.reduce((sum, r) => sum + r.length, 0);
      onComplete([
        { label: 'مجموعات عُدّت', value: String(total) },
        { label: 'توصيلات غير صحيحة', value: String(wrong + (ok ? 0 : 1)) },
        ...(mode === 'assessment'
          ? [{ label: 'توصيلات صحيحة', value: outOf(total - wrong - (ok ? 0 : 1), total) }]
          : []),
      ]);
    }, 650);
  };

  return (
    <GameFrame
      scene="home"
      place="غرفة الألعاب"
      instruction="عدّ الأشياء في كل مجموعة، ثم صِلها بعددها."
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={['ضع إصبعك على كل شيء وأنت تعدّ.', 'ابدأ بالمجموعة الأصغر.']}
      feedback={feedback}
    >
      <ConnectBoard
        key={round}
        label="لوحة توصيل المجموعات بالأعداد"
        start={groups.map((group) => ({
          id: String(group.n),
          label: `مجموعة ${group.object.name}`,
          content: (
            <span className={styles.group} data-scatter={level !== 'easy' || undefined}>
              {Array.from({ length: group.n }, (_, i) => (
                <Art key={i} id={group.object.art} size="1.9rem" />
              ))}
            </span>
          ),
        }))}
        end={numbers.map((n) => ({
          id: String(n),
          label: `العدد ${String(n)}`,
          content: <span className={styles.number}>{n}</span>,
        }))}
        links={links}
        rejected={rejected}
        onConnect={connect}
        tone={mode === 'assessment' ? 'neutral' : 'success'}
      />
    </GameFrame>
  );
}
