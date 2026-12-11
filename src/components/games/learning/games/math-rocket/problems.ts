import type { Difficulty } from '@/components/games/real/types';
import { randomInt } from '@/components/games/learning/kit/random';

export interface Problem {
  text: string;
  answer: number;
}

/** Age-appropriate operations: add/subtract within 20, or multiply/divide and two steps. */
export function rocketProblems(level: Difficulty, random: () => number = Math.random): Problem[] {
  const out: Problem[] = [];
  for (let i = 0; i < 5; i += 1) {
    if (level === 'hard') {
      const kind = i % 3;
      if (kind === 0) {
        const a = randomInt(2, 9, random);
        const b = randomInt(2, 6, random);
        out.push({ text: `${String(a)} × ${String(b)}`, answer: a * b });
      } else if (kind === 1) {
        const b = randomInt(2, 6, random);
        const q = randomInt(2, 9, random);
        out.push({ text: `${String(b * q)} ÷ ${String(b)}`, answer: q });
      } else {
        const a = randomInt(10, 30, random);
        const b = randomInt(5, 20, random);
        const c = randomInt(2, Math.min(9, a + b - 1), random);
        out.push({ text: `${String(a)} + ${String(b)} − ${String(c)}`, answer: a + b - c });
      }
      continue;
    }
    if (i % 2 === 0) {
      const a = randomInt(2, 12, random);
      const b = randomInt(1, 20 - a, random);
      out.push({ text: `${String(a)} + ${String(b)}`, answer: a + b });
    } else {
      const a = randomInt(6, 20, random);
      const b = randomInt(1, a - 1, random);
      out.push({ text: `${String(a)} − ${String(b)}`, answer: a - b });
    }
  }
  return out;
}
