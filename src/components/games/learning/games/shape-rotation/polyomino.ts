import type { Difficulty } from '@/components/games/real/types';
import { pick, randomInt } from '@/components/games/learning/kit/random';

export type Cell = readonly [number, number];

export interface Polyomino {
  id: string;
  cells: readonly Cell[];
  fill: string;
}

/** Asymmetric pieces, so every rotation (and the mirror image) looks different. */
export const PIECES: readonly Polyomino[] = [
  {
    id: 'L',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
    ],
    fill: '#6366f1',
  },
  {
    id: 'P',
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
    ],
    fill: '#14b8a6',
  },
  {
    id: 'F',
    cells: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    fill: '#f59e0b',
  },
  {
    id: 'N',
    cells: [
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 2],
      [0, 3],
    ],
    fill: '#ec4899',
  },
  {
    id: 'Y',
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    fill: '#8b5cf6',
  },
  {
    id: 'W',
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 2],
    ],
    fill: '#0ea5e9',
  },
];

export interface Orientation {
  /** Quarter turns clockwise (any integer). */
  turns: number;
  flipped: boolean;
}

/** Rotate clockwise (screen coordinates, y down) `turns` times, then mirror left–right. */
export function orient(cells: readonly Cell[], { turns, flipped }: Orientation): Cell[] {
  const q = ((turns % 4) + 4) % 4;
  return cells.map(([x, y]) => {
    let px = x;
    let py = y;
    for (let i = 0; i < q; i += 1) {
      const nx = -py;
      py = px;
      px = nx;
    }
    return [flipped ? -px : px, py] as const;
  });
}

export function normalize(cells: readonly Cell[]): string {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells
    .map(([x, y]) => `${String(x - minX)},${String(y - minY)}`)
    .sort()
    .join(' ');
}

export function sameShape(a: readonly Cell[], b: readonly Cell[]): boolean {
  return normalize(a) === normalize(b);
}

export interface RotationRound {
  piece: Polyomino;
  target: Orientation;
}

export function rotationRounds(
  level: Difficulty,
  random: () => number,
  count = 5,
): RotationRound[] {
  return pick(PIECES, count, random).map((piece) => {
    let target: Orientation = { turns: 1, flipped: false };
    for (let attempt = 0; attempt < 10; attempt += 1) {
      target = { turns: randomInt(0, 3, random), flipped: level === 'hard' && random() < 0.5 };
      if (!sameShape(orient(piece.cells, target), piece.cells)) break;
    }
    return { piece, target };
  });
}
