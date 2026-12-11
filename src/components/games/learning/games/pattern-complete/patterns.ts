import type { Difficulty } from '@/components/games/real/types';
import { pick, randomInt, shuffle } from '@/components/games/learning/kit/random';

export type BeadShape = 'circle' | 'square' | 'triangle' | 'star';
export type BeadColor = 'red' | 'blue' | 'yellow' | 'green';

export type Token =
  | { kind: 'bead'; shape: BeadShape; color: BeadColor }
  | { kind: 'text'; text: string }
  | { kind: 'arrow'; rotation: number };

export interface PatternRound {
  rule: string;
  tokens: Token[];
  gap: number;
  options: Token[];
}

export const COLOR_NAMES: Record<BeadColor, string> = {
  red: 'أحمر',
  blue: 'أزرق',
  yellow: 'أصفر',
  green: 'أخضر',
};
export const SHAPE_NAMES: Record<BeadShape, string> = {
  circle: 'دائرة',
  square: 'مربع',
  triangle: 'مثلث',
  star: 'نجمة',
};
const SHAPES: BeadShape[] = ['circle', 'square', 'triangle', 'star'];
const COLORS: BeadColor[] = ['red', 'blue', 'yellow', 'green'];
const ALPHABET = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س'];
const ARROW_WORDS: Record<number, string> = {
  0: 'سهم للأعلى',
  90: 'سهم لليمين',
  180: 'سهم للأسفل',
  270: 'سهم لليسار',
};

export function tokenKey(token: Token): string {
  switch (token.kind) {
    case 'bead':
      return `b-${token.shape}-${token.color}`;
    case 'text':
      return `t-${token.text}`;
    case 'arrow':
      return `a-${String(token.rotation)}`;
  }
}

export function tokenName(token: Token): string {
  switch (token.kind) {
    case 'bead':
      return `${SHAPE_NAMES[token.shape]} ${COLOR_NAMES[token.color]}`;
    case 'text':
      return token.text;
    case 'arrow':
      return ARROW_WORDS[token.rotation] ?? 'سهم';
  }
}

const MOTIFS: Record<string, number[]> = {
  AB: [0, 1],
  AAB: [0, 0, 1],
  ABB: [0, 1, 1],
  ABC: [0, 1, 2],
  AABB: [0, 0, 1, 1],
};

function repeatMotif(units: Token[], motif: number[], length: number): Token[] {
  return Array.from(
    { length },
    (_, i) => units[motif[i % motif.length] ?? 0] ?? units[0] ?? { kind: 'text', text: '' },
  );
}

function beads(count: number, random: () => number, vary: 'both' | 'color' | 'shape'): Token[] {
  const shapes = pick(SHAPES, count, random);
  const colors = pick(COLORS, count, random);
  const fixedShape = shapes[0] ?? 'circle';
  const fixedColor = colors[0] ?? 'red';
  return Array.from({ length: count }, (_, i) => ({
    kind: 'bead' as const,
    shape: vary === 'color' ? fixedShape : (shapes[i] ?? 'circle'),
    color: vary === 'shape' ? fixedColor : (colors[i] ?? 'red'),
  }));
}

function distractors(answer: Token, sample: Token[], random: () => number): Token[] {
  const pool: Token[] = [...sample];
  if (answer.kind === 'bead') {
    SHAPES.forEach((shape) => pool.push({ kind: 'bead', shape, color: answer.color }));
    COLORS.forEach((color) => pool.push({ kind: 'bead', shape: answer.shape, color }));
  } else if (answer.kind === 'arrow') {
    [0, 90, 180, 270].forEach((rotation) => pool.push({ kind: 'arrow', rotation }));
  } else {
    const n = Number(answer.text);
    if (!Number.isNaN(n))
      [n - 1, n + 1, n + 2, n - 2]
        .filter((v) => v >= 0)
        .forEach((v) => pool.push({ kind: 'text', text: String(v) }));
    else ALPHABET.slice(0, 8).forEach((text) => pool.push({ kind: 'text', text }));
  }
  const unique = [...new Map(pool.map((token) => [tokenKey(token), token])).values()].filter(
    (token) => tokenKey(token) !== tokenKey(answer),
  );
  return pick(unique, 3, random);
}

function build(rule: string, tokens: Token[], gap: number, random: () => number): PatternRound {
  const answer = tokens[gap] ?? tokens[0] ?? { kind: 'text', text: '' };
  return {
    rule,
    tokens,
    gap,
    options: shuffle([answer, ...distractors(answer, tokens, random)], random),
  };
}

function easyRound(random: () => number): PatternRound {
  const motif = pick(['AB', 'AB', 'AAB', 'ABB'], 1, random)[0] ?? 'AB';
  const pattern = MOTIFS[motif] ?? [0, 1];
  const tokens = repeatMotif(beads(2, random, 'both'), pattern, pattern.length * 2 + 1);
  return build(motif, tokens, tokens.length - 1, random);
}

function mediumRound(random: () => number, r: number): PatternRound {
  if (r === 3) {
    const letters = pick(ALPHABET, 2, random).map((text) => ({ kind: 'text' as const, text }));
    const tokens = repeatMotif(letters, [0, 1, 1], 7);
    return build('ABB', tokens, randomInt(3, 6, random), random);
  }
  const motif = pick(['ABC', 'AABB', 'ABB', 'ABC'], 1, random)[0] ?? 'ABC';
  const pattern = MOTIFS[motif] ?? [0, 1, 2];
  const units = beads(3, random, r % 2 === 0 ? 'color' : 'shape');
  const tokens = repeatMotif(units, pattern, pattern.length * 2 + 1);
  return build(motif, tokens, randomInt(pattern.length, tokens.length - 1, random), random);
}

function hardRound(random: () => number, r: number): PatternRound {
  switch (r % 5) {
    case 0: {
      const step = randomInt(2, 5, random);
      const start = randomInt(1, 6, random);
      const tokens = Array.from({ length: 6 }, (_, i) => ({
        kind: 'text' as const,
        text: String(start + i * step),
      }));
      return build(`+${String(step)}`, tokens, randomInt(2, 5, random), random);
    }
    case 1: {
      const from = randomInt(0, ALPHABET.length - 6, random);
      const tokens = ALPHABET.slice(from, from + 6).map((text) => ({
        kind: 'text' as const,
        text,
      }));
      return build('alphabet', tokens, randomInt(2, 5, random), random);
    }
    case 2: {
      const turn = pick([90, 270], 1, random)[0] ?? 90;
      const tokens = Array.from({ length: 7 }, (_, i) => ({
        kind: 'arrow' as const,
        rotation: (i * turn) % 360,
      }));
      return build('rotate', tokens, randomInt(3, 6, random), random);
    }
    case 3: {
      // Two rules together: colours repeat AB while shapes repeat ABC.
      const colors = pick(COLORS, 2, random);
      const shapes = pick(SHAPES, 3, random);
      const tokens = Array.from({ length: 7 }, (_, i) => ({
        kind: 'bead' as const,
        color: colors[i % 2] ?? 'red',
        shape: shapes[i % 3] ?? 'circle',
      }));
      return build('AB+ABC', tokens, randomInt(4, 6, random), random);
    }
    default: {
      const start = randomInt(1, 3, random);
      const tokens = Array.from({ length: 6 }, (_, i) => ({
        kind: 'text' as const,
        text: String(start * 2 ** i),
      }));
      return build('×2', tokens, randomInt(3, 5, random), random);
    }
  }
}

export function patternRounds(level: Difficulty, random: () => number, count = 5): PatternRound[] {
  return Array.from({ length: count }, (_, r) => {
    if (level === 'easy') return easyRound(random);
    if (level === 'medium') return mediumRound(random, r);
    return hardRound(random, r);
  });
}
