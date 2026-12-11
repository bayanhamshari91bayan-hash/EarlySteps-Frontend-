import type { Difficulty } from '@/components/games/real/types';
import { pick, randomInt, shuffle } from '@/components/games/learning/kit/random';

export interface BridgeRound {
  /** Plank labels; null = a gap to fill. */
  planks: (string | null)[];
  /** The value each gap needs, in plank order. */
  answers: string[];
  pieces: string[];
  rule: string;
}

function sequence(start: number, step: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + step * i);
}

function withGaps(values: number[], gaps: number, random: () => number, rule: string): BridgeRound {
  const positions = pick(
    values.map((_, i) => i).filter((i) => i > 0),
    gaps,
    random,
  ).sort((a, b) => a - b);
  const answers = positions.map((i) => String(values[i] ?? 0));
  const near = answers.flatMap((a) => [String(Number(a) + 1), String(Number(a) - 1)]);
  const distractors = shuffle(
    near.filter((n) => !answers.includes(n) && Number(n) >= 0),
    random,
  ).slice(0, 2);
  return {
    planks: values.map((v, i) => (positions.includes(i) ? null : String(v))),
    answers,
    pieces: shuffle([...answers, ...distractors], random),
    rule,
  };
}

export function bridgeRounds(level: Difficulty, random: () => number = Math.random): BridgeRound[] {
  if (level === 'hard') {
    const down = randomInt(30, 40, random);
    const a = randomInt(6, 15, random);
    const b = randomInt(4, 12, random);
    return [
      withGaps(sequence(randomInt(1, 5, random), 3, 6), 2, random, 'نضيف 3 كل مرة'),
      withGaps(sequence(down, -4, 6), 2, random, 'نطرح 4 كل مرة'),
      withGaps([2, 4, 8, 16, 32], 2, random, 'نضاعف العدد كل مرة'),
      {
        planks: [String(a), '+', null, '=', String(a + b)],
        answers: [String(b)],
        pieces: shuffle([String(b), String(b + 1), String(b - 1), String(a + b)], random),
        rule: 'ما العدد الذي يكمل المعادلة؟',
      },
    ];
  }
  const step1 = pick([1, 2], 1, random)[0] ?? 1;
  return [
    withGaps(
      sequence(randomInt(1, 4, random), step1, 6),
      2,
      random,
      `نضيف ${String(step1)} كل مرة`,
    ),
    withGaps(sequence(2, 2, 6), 2, random, 'نعدّ بالاثنين'),
    withGaps(sequence(5, 5, 6), 2, random, 'نعدّ بالخمسات'),
    withGaps(sequence(10, 10, 6), 2, random, 'نعدّ بالعشرات'),
  ];
}
