import type { Difficulty } from '@/components/games/real/types';
import { letterByChar } from '@/components/games/learning/content/letters';
import { pick, shuffle } from '@/components/games/learning/kit/random';

/** Letter bodies (writing paths of the shared body) — the same paths the tracing game uses. */
export const BODIES = {
  ba: ['M80 46 C80 58 76 64 64 64 L34 64 C26 64 21 60 20 52'],
  jim: ['M34 30 Q50 25 66 30 L38 50 C22 62 28 86 54 86 Q66 86 74 80'],
  dal: ['M44 32 C54 42 62 52 60 61 Q58 66 50 66 L34 66'],
  ra: ['M58 42 C61 56 55 72 32 80'],
  sin: [
    'M88 44 Q88 60 80 59 Q74 58 74 47 Q74 60 66 59 Q60 58 60 47 L60 60 C60 80 42 86 28 82 C20 79 17 72 18 64',
  ],
  sad: [
    'M60 60 C62 42 94 40 90 56 Q88 63 74 63 L60 63 Q56 63 56 52 L56 62 C56 80 40 86 28 82 C20 79 17 72 18 64',
  ],
  ta: ['M28 64 L66 64 C82 64 82 42 62 42 C50 42 44 52 40 62', 'M44 20 L44 60'],
  ain: ['M64 30 C52 22 38 32 46 43 Q52 50 68 48 C42 54 28 68 36 80 Q46 90 74 82'],
  fa: ['M76 52 C66 52 64 38 74 38 C84 38 87 50 81 58 Q77 64 64 64 L30 64 C24 64 20 60 20 52'],
  qaf: ['M64 50 C54 50 52 36 62 36 C72 36 75 48 71 58 C66 74 52 84 38 80 C28 77 26 68 28 62'],
} as const;
export type BodyId = keyof typeof BODIES;

export const BODY_NAMES: Record<BodyId, string> = {
  ba: 'جسم يشبه القارب',
  jim: 'جسم له رأس وبطن',
  dal: 'جسم صغير مائل',
  ra: 'جسم ينزل تحت السطر',
  sin: 'جسم بثلاثة أسنان',
  sad: 'جسم بحلقة وبطن',
  ta: 'جسم بحلقة وعصا',
  ain: 'جسم بفم مفتوح',
  fa: 'جسم برأس صغير وذيل',
  qaf: 'جسم برأس وبطن عميق',
};

export type DotSide = 'above' | 'below';

export interface PuzzleTarget {
  char: string;
  name: string;
  body: BodyId;
  dots: Record<DotSide, number>;
}

const T = (char: string, body: BodyId, above: number, below: number): PuzzleTarget => ({
  char,
  name: letterByChar(char)?.name ?? char,
  body,
  dots: { above, below },
});

export const PUZZLE_TARGETS: readonly PuzzleTarget[] = [
  T('ب', 'ba', 0, 1),
  T('ت', 'ba', 2, 0),
  T('ث', 'ba', 3, 0),
  T('ج', 'jim', 0, 1),
  T('ح', 'jim', 0, 0),
  T('خ', 'jim', 1, 0),
  T('د', 'dal', 0, 0),
  T('ذ', 'dal', 1, 0),
  T('ر', 'ra', 0, 0),
  T('ز', 'ra', 1, 0),
  T('س', 'sin', 0, 0),
  T('ش', 'sin', 3, 0),
  T('ص', 'sad', 0, 0),
  T('ض', 'sad', 1, 0),
  T('ط', 'ta', 0, 0),
  T('ظ', 'ta', 1, 0),
  T('ع', 'ain', 0, 0),
  T('غ', 'ain', 1, 0),
  T('ف', 'fa', 1, 0),
  T('ق', 'qaf', 2, 0),
];

/** Where dots sit for each body (writing positions of the real letters). */
export const DOT_SPOTS: Record<BodyId, Record<DotSide, readonly { x: number; y: number }[]>> = {
  ba: {
    above: [
      { x: 56, y: 48 },
      { x: 44, y: 48 },
      { x: 50, y: 38 },
    ],
    below: [{ x: 50, y: 76 }],
  },
  jim: { above: [{ x: 50, y: 18 }], below: [{ x: 50, y: 66 }] },
  dal: { above: [{ x: 46, y: 20 }], below: [{ x: 48, y: 78 }] },
  ra: { above: [{ x: 58, y: 30 }], below: [{ x: 40, y: 90 }] },
  sin: {
    above: [
      { x: 81, y: 34 },
      { x: 67, y: 34 },
      { x: 74, y: 25 },
    ],
    below: [{ x: 74, y: 72 }],
  },
  sad: { above: [{ x: 76, y: 34 }], below: [{ x: 76, y: 74 }] },
  ta: { above: [{ x: 60, y: 30 }], below: [{ x: 56, y: 76 }] },
  ain: { above: [{ x: 54, y: 16 }], below: [{ x: 56, y: 70 }] },
  fa: {
    above: [
      { x: 74, y: 26 },
      { x: 64, y: 26 },
    ],
    below: [{ x: 74, y: 74 }],
  },
  qaf: {
    above: [
      { x: 68, y: 24 },
      { x: 57, y: 24 },
    ],
    below: [{ x: 62, y: 70 }],
  },
};

export interface PuzzleRound {
  target: PuzzleTarget;
  bodies: BodyId[];
}

const ROUNDS: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };
const OPTIONS: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };

export function puzzleRounds(level: Difficulty, random: () => number = Math.random): PuzzleRound[] {
  // Foundation: dotted members of the most frequent groups; later levels: every group.
  const pool =
    level === 'easy'
      ? PUZZLE_TARGETS.filter((t) => ['ب', 'ت', 'ج', 'خ', 'ز', 'ذ', 'ف', 'ن'].includes(t.char))
      : PUZZLE_TARGETS;
  return pick(pool, ROUNDS[level], random).map((target) => {
    const others = shuffle(
      (Object.keys(BODIES) as BodyId[]).filter((body) => body !== target.body),
      random,
    ).slice(0, OPTIONS[level] - 1);
    return { target, bodies: shuffle([target.body, ...others], random) };
  });
}

/** Whether the built letter is the target: right body and the right dots on each side. */
export function isBuilt(
  target: PuzzleTarget,
  body: BodyId | null,
  dots: Record<DotSide, number>,
): boolean {
  return (
    body === target.body && dots.above === target.dots.above && dots.below === target.dots.below
  );
}

/** A friendly explanation of what is still different. */
export function puzzleAdvice(
  target: PuzzleTarget,
  body: BodyId | null,
  dots: Record<DotSide, number>,
): string {
  if (body !== target.body) return 'هذا الجسم لحرف آخر. جرّب جسمًا غيره.';
  if (dots.above !== target.dots.above) {
    if (target.dots.above === 0) return `حرف ${target.name} ليس فوقه نقاط.`;
    return `حرف ${target.name} فوقه ${dotsWord(target.dots.above)}.`;
  }
  if (dots.below !== target.dots.below) {
    return target.dots.below === 0
      ? `حرف ${target.name} ليس تحته نقطة.`
      : `حرف ${target.name} له نقطة في الأسفل.`;
  }
  return '';
}

function dotsWord(count: number): string {
  if (count === 1) return 'نقطة واحدة';
  if (count === 2) return 'نقطتان';
  return `${String(count)} نقاط`;
}
