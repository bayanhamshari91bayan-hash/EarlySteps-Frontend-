import type { Difficulty } from '@/components/games/real/types';
import { randomInt } from '@/components/games/learning/kit/random';

export interface BalanceRound {
  /** Blocks fixed on the left pan. */
  left: number[];
  /** Blocks already on the child's pan. */
  start: number[];
  /** Blocks the child can add. */
  tray: number[];
}

/** Beam angle in degrees: proportional to the real difference, capped so it stays on screen. */
export function beamAngle(left: number, right: number): number {
  return Math.max(-20, Math.min(20, (right - left) * 3));
}

export function balanceRounds(
  level: Difficulty,
  random: () => number = Math.random,
): BalanceRound[] {
  return Array.from({ length: 4 }, (_, i) => {
    if (level === 'hard') {
      const a = randomInt(4, 9, random);
      const b = randomInt(3, 8, random);
      const c = randomInt(2, Math.min(9, a + b - 2), random);
      return { left: [a, b], start: [c], tray: [1, 2, 3, 4, 5, 10] };
    }
    const target = randomInt(4 + i, 9 + i, random);
    return { left: [target], start: [], tray: [1, 2, 3, 4, 5] };
  });
}
