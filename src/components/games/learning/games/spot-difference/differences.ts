import type { Difficulty } from '@/components/games/real/types';
import type { ArtId } from '@/components/games/learning/kit/art';
import { pick, shuffle } from '@/components/games/learning/kit/random';

export type ChangeKind = 'missing' | 'swapped' | 'bigger' | 'turned' | 'moved';

export interface Cell {
  index: number;
  left: { art: ArtId; scale: number; rotation: number; shift: number } | null;
  right: { art: ArtId; scale: number; rotation: number; shift: number } | null;
  change: ChangeKind | null;
}

export interface DiffRound {
  cols: number;
  cells: Cell[];
  differences: number;
}

const CITY_ART: readonly ArtId[] = [
  'house',
  'tree',
  'car',
  'bus',
  'bicycle',
  'traffic',
  'sun',
  'cloud',
  'flower',
  'school',
  'umbrella',
  'ball',
  'lamp',
  'bag',
  'kettle',
  'gift',
  'boat',
  'plane',
  'train',
  'star',
  'moon',
  'rose',
  'tent',
  'robot',
];

const LEVELS: Record<
  Difficulty,
  { cells: number; cols: number; differences: number; kinds: ChangeKind[] }
> = {
  easy: { cells: 6, cols: 3, differences: 3, kinds: ['missing', 'swapped'] },
  medium: { cells: 9, cols: 3, differences: 4, kinds: ['missing', 'swapped', 'bigger'] },
  hard: {
    cells: 12,
    cols: 4,
    differences: 5,
    kinds: ['missing', 'swapped', 'bigger', 'turned', 'moved'],
  },
};

export function diffRounds(level: Difficulty, random: () => number, count = 2): DiffRound[] {
  const shape = LEVELS[level];
  return Array.from({ length: count }, () => {
    const arts = pick(CITY_ART, shape.cells, random);
    const spare = CITY_ART.filter((art) => !arts.includes(art));
    const changed = new Set(
      pick(
        Array.from({ length: shape.cells }, (_, i) => i),
        shape.differences,
        random,
      ),
    );
    let kindIndex = 0;
    const kinds = shuffle(shape.kinds, random);
    const cells = arts.map((art, index): Cell => {
      const base = { art, scale: 1, rotation: 0, shift: 0 };
      if (!changed.has(index)) return { index, left: base, right: base, change: null };
      const change = kinds[kindIndex % kinds.length] ?? 'missing';
      kindIndex += 1;
      switch (change) {
        case 'missing':
          return { index, left: base, right: null, change };
        case 'swapped':
          return {
            index,
            left: base,
            right: { ...base, art: spare[index % spare.length] ?? 'star' },
            change,
          };
        case 'bigger':
          return { index, left: { ...base, scale: 0.6 }, right: base, change };
        case 'turned':
          return { index, left: base, right: { ...base, rotation: 180 }, change };
        case 'moved':
          return { index, left: base, right: { ...base, shift: 30 }, change };
      }
    });
    return { cols: shape.cols, cells, differences: shape.differences };
  });
}
