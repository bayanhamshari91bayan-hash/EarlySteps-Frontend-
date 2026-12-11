import type { Difficulty } from '@/components/games/real/types';
import { randomInt } from '@/components/games/learning/kit/random';

export interface LineTask {
  text: string;
  start: number;
  target: number;
}

export interface LineScale {
  max: number;
  /** Ticks with a number under them. */
  labelEvery: number;
  steps: readonly number[];
}

export const SCALES: Record<Difficulty, LineScale> = {
  easy: { max: 10, labelEvery: 1, steps: [-1, 1] },
  medium: { max: 20, labelEvery: 1, steps: [-1, 1] },
  hard: { max: 100, labelEvery: 10, steps: [-10, -1, 1, 10] },
};

/** Moving forward is addition, moving back is subtraction (no negative numbers at these ages). */
export function lineTasks(level: Difficulty, random: () => number = Math.random): LineTask[] {
  return Array.from({ length: 4 }, (_, i) => {
    if (level === 'easy') {
      const target = randomInt(1, 10, random);
      return { text: `حرّك السيارة إلى العدد ${String(target)}.`, start: 0, target };
    }
    if (level === 'medium') {
      const start = randomInt(2, 12, random);
      if (i % 2 === 0) {
        const step = randomInt(2, Math.min(8, 20 - start), random);
        return {
          text: `السيارة عند ${String(start)}. تقدّم ${String(step)} خطوات.`,
          start,
          target: start + step,
        };
      }
      const step = randomInt(1, start - 1, random);
      return {
        text: `السيارة عند ${String(start)}. ارجع ${String(step)} خطوات.`,
        start,
        target: start - step,
      };
    }
    const start = randomInt(15, 80, random);
    if (i % 2 === 0) {
      const step = randomInt(11, Math.min(35, 100 - start), random);
      return {
        text: `السيارة عند ${String(start)}. تقدّم ${String(step)}.`,
        start,
        target: start + step,
      };
    }
    const step = randomInt(11, start - 5, random);
    return {
      text: `السيارة عند ${String(start)}. ارجع ${String(step)}.`,
      start,
      target: start - step,
    };
  });
}
