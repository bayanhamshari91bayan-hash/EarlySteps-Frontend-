import type { Difficulty } from '@/components/games/real/types';
import type { ArtId } from '@/components/games/learning/kit/art';
import { PICTURE_WORDS } from '@/components/games/learning/content/words';
import { pick, shuffle } from '@/components/games/learning/kit/random';

export interface SceneObject {
  key: string;
  art: ArtId;
  name: string;
  /** Centre and size in % of the scene; rotation in degrees. */
  x: number;
  y: number;
  size: number;
  rotation: number;
  target: boolean;
}

export interface HiddenRound {
  objects: SceneObject[];
  targets: SceneObject[];
}

interface LevelShape {
  cols: number;
  rows: number;
  targets: number;
  size: [number, number];
  tilt: number;
}

export const HIDDEN_LEVELS: Record<Difficulty, LevelShape> = {
  easy: { cols: 4, rows: 3, targets: 3, size: [17, 21], tilt: 0 },
  medium: { cols: 5, rows: 4, targets: 4, size: [12, 16], tilt: 25 },
  hard: { cols: 6, rows: 4, targets: 5, size: [10, 13], tilt: 45 },
};

const UNIQUE = [...new Map(PICTURE_WORDS.map((entry) => [entry.art, entry])).values()];

/** Objects scattered over a jittered grid so each one is findable but the scene feels busy. */
export function hiddenRounds(level: Difficulty, random: () => number, count = 2): HiddenRound[] {
  const shape = HIDDEN_LEVELS[level];
  const cells = shape.cols * shape.rows;
  return Array.from({ length: count }, (_, round) => {
    const chosen = pick(UNIQUE, cells, random);
    const cellW = 100 / shape.cols;
    const cellH = 100 / shape.rows;
    const order = shuffle(
      Array.from({ length: cells }, (_, i) => i),
      random,
    );
    const objects = chosen.map((entry, i): SceneObject => {
      const cell = order[i] ?? i;
      const col = cell % shape.cols;
      const row = Math.floor(cell / shape.cols);
      const jitter = () => (random() - 0.5) * 0.35;
      return {
        key: `${String(round)}-${entry.art}`,
        art: entry.art,
        name: entry.word,
        x: (col + 0.5 + jitter()) * cellW,
        y: (row + 0.5 + jitter()) * cellH,
        size: shape.size[0] + random() * (shape.size[1] - shape.size[0]),
        rotation: Math.round((random() - 0.5) * 2 * shape.tilt),
        target: i < shape.targets,
      };
    });
    return { objects, targets: objects.filter((item) => item.target) };
  });
}
