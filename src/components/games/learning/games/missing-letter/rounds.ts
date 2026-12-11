import type { Difficulty } from '@/components/games/real/types';
import {
  ARABIC_LETTERS,
  letterByChar,
  SIMILAR_GROUPS,
} from '@/components/games/learning/content/letters';
import { PICTURE_WORDS, type PictureWord } from '@/components/games/learning/content/words';
import { pick, shuffle } from '@/components/games/learning/kit/random';

export type GapPosition = 'start' | 'middle' | 'end';

export interface MissingRound {
  word: PictureWord;
  index: number;
  position: GapPosition;
  answer: string;
  options: string[];
}

const ROUNDS = 5;
const OPTIONS: Record<Difficulty, number> = { easy: 3, medium: 3, hard: 4 };
const POSITIONS: Record<Difficulty, readonly GapPosition[]> = {
  easy: ['start'],
  medium: ['start', 'end'],
  hard: ['start', 'middle', 'end'],
};

function positionOf(index: number, length: number): GapPosition {
  if (index === 0) return 'start';
  if (index === length - 1) return 'end';
  return 'middle';
}

/** Letters that look alike come first as distractors at the harder level. */
function distractors(
  answer: string,
  count: number,
  level: Difficulty,
  random: () => number,
): string[] {
  const similar =
    SIMILAR_GROUPS.find((group) => group.includes(answer))?.filter((c) => c !== answer) ?? [];
  const others = shuffle(
    ARABIC_LETTERS.map((letter) => letter.char).filter((c) => c !== answer && !similar.includes(c)),
    random,
  );
  const pool = level === 'hard' ? [...shuffle(similar, random), ...others] : others;
  return pool.slice(0, count);
}

export function missingRounds(
  level: Difficulty,
  random: () => number = Math.random,
): MissingRound[] {
  const words = PICTURE_WORDS.filter(
    (item) => item.letters.length >= 3 && item.letters.length <= 5,
  );
  const out: MissingRound[] = [];
  for (const word of shuffle(words, random)) {
    if (out.length >= ROUNDS) break;
    const candidates = word.letters
      .map((char, index) => ({ char, index, position: positionOf(index, word.letters.length) }))
      .filter(
        (item) => Boolean(letterByChar(item.char)) && POSITIONS[level].includes(item.position),
      );
    const choice = pick(candidates, 1, random)[0];
    if (!choice) continue;
    out.push({
      word,
      index: choice.index,
      position: choice.position,
      answer: choice.char,
      options: shuffle(
        [choice.char, ...distractors(choice.char, OPTIONS[level] - 1, level, random)],
        random,
      ),
    });
  }
  return out;
}
