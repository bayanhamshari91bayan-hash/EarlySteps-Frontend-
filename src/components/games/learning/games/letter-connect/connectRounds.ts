import { letterByChar, SIMILAR_GROUPS } from '@/components/games/learning/content/letters';
import {
  PICTURE_WORDS,
  wordsStartingWith,
  type PictureWord,
} from '@/components/games/learning/content/words';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import type { Difficulty } from '@/components/games/real/types';

export interface ConnectPair {
  letter: string;
  name: string;
  word: PictureWord;
}

const SIZE: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };

/**
 * Two rounds of letter ↔ picture pairs. Hard rounds mix letters that differ only by dots, so the
 * child must look at the dots, not just the body.
 */
export function connectRounds(
  level: Difficulty,
  random: () => number = Math.random,
): ConnectPair[][] {
  const available = [...new Set(PICTURE_WORDS.map((item) => item.first))].filter((char) =>
    Boolean(letterByChar(char)),
  );
  const rounds: ConnectPair[][] = [];
  const used = new Set<string>();
  for (let r = 0; r < 2; r += 1) {
    let letters: string[] = [];
    if (level === 'hard') {
      const groups = shuffle(SIMILAR_GROUPS, random).filter((group) =>
        group.every((char) => available.includes(char)),
      );
      for (const group of groups) {
        if (letters.length + group.length > SIZE.hard) continue;
        if (group.some((char) => used.has(char))) continue;
        letters.push(...group);
      }
    }
    const rest = shuffle(
      available.filter((char) => !letters.includes(char) && !used.has(char)),
      random,
    );
    letters = [...letters, ...rest].slice(0, SIZE[level]);
    letters.forEach((char) => used.add(char));
    rounds.push(
      letters.map((char) => {
        const word = pick(wordsStartingWith(char), 1, random)[0];
        const letter = letterByChar(char);
        if (!word || !letter) throw new Error(`No word for ${char}`);
        return { letter: char, name: letter.name, word };
      }),
    );
  }
  return rounds;
}
