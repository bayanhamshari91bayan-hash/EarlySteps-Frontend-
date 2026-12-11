import type { Difficulty } from '@/components/games/real/types';
import { pick, shuffle } from '@/components/games/learning/kit/random';

export type ShapeKind =
  'square' | 'rect' | 'bar' | 'triangle' | 'rightTri' | 'circle' | 'semicircle' | 'trapezoid';

interface ShapeInfo {
  name: string;
  /** Path in a 100×100 box. */
  path: string;
  /** Rotations (degrees) that look the same: 90 for a square, 180 for a rectangle, 360 for none. */
  symmetry: number;
  fill: string;
}

export const SHAPES: Record<ShapeKind, ShapeInfo> = {
  square: { name: 'مربع', path: 'M8 8 H92 V92 H8 Z', symmetry: 90, fill: '#60a5fa' },
  rect: { name: 'مستطيل', path: 'M5 30 H95 V70 H5 Z', symmetry: 180, fill: '#a78bfa' },
  bar: { name: 'مستطيل رفيع', path: 'M5 43 H95 V57 H5 Z', symmetry: 180, fill: '#a16207' },
  triangle: { name: 'مثلث', path: 'M50 15 L95 85 L5 85 Z', symmetry: 360, fill: '#f87171' },
  rightTri: { name: 'مثلث قائم', path: 'M90 10 L90 90 L10 90 Z', symmetry: 360, fill: '#2dd4bf' },
  circle: {
    name: 'دائرة',
    path: 'M5 50 A45 45 0 1 0 95 50 A45 45 0 1 0 5 50 Z',
    symmetry: 1,
    fill: '#fbbf24',
  },
  semicircle: {
    name: 'نصف دائرة',
    path: 'M5 30 A45 45 0 0 0 95 30 Z',
    symmetry: 360,
    fill: '#fb923c',
  },
  trapezoid: { name: 'شبه منحرف', path: 'M5 30 H95 L78 70 H22 Z', symmetry: 360, fill: '#34d399' },
};

export interface Slot {
  id: string;
  kind: ShapeKind;
  /** Top-left corner and size of the slot box, in % of the blueprint. */
  x: number;
  y: number;
  size: number;
  rotation: number;
}

export interface Design {
  id: string;
  name: string;
  slots: readonly Slot[];
}

export const DESIGNS: readonly Design[] = [
  {
    id: 'house',
    name: 'بيت',
    slots: [
      { id: 'body', kind: 'square', x: 25, y: 45, size: 50, rotation: 0 },
      { id: 'roof', kind: 'triangle', x: 25, y: 2, size: 50, rotation: 0 },
      { id: 'door', kind: 'rect', x: 34, y: 67, size: 26, rotation: 90 },
      { id: 'window', kind: 'circle', x: 54, y: 52, size: 16, rotation: 0 },
    ],
  },
  {
    id: 'boat',
    name: 'قارب',
    slots: [
      { id: 'hull', kind: 'trapezoid', x: 15, y: 50, size: 70, rotation: 0 },
      { id: 'mast', kind: 'bar', x: 28, y: 15, size: 56, rotation: 90 },
      { id: 'sail', kind: 'rightTri', x: 14, y: 18, size: 40, rotation: 0 },
      { id: 'jib', kind: 'rightTri', x: 59, y: 26, size: 32, rotation: 90 },
    ],
  },
  {
    id: 'rocket',
    name: 'صاروخ',
    slots: [
      { id: 'body', kind: 'rect', x: 25, y: 22, size: 50, rotation: 90 },
      { id: 'nose', kind: 'triangle', x: 39, y: 4, size: 22, rotation: 0 },
      { id: 'window', kind: 'circle', x: 44, y: 32, size: 12, rotation: 0 },
      { id: 'finLeft', kind: 'rightTri', x: 24, y: 56, size: 17, rotation: 0 },
      { id: 'finRight', kind: 'rightTri', x: 59, y: 56, size: 17, rotation: 90 },
      { id: 'flame', kind: 'semicircle', x: 38, y: 66, size: 24, rotation: 0 },
    ],
  },
  {
    id: 'tree',
    name: 'شجرة',
    slots: [
      { id: 'trunk', kind: 'rect', x: 30, y: 52, size: 40, rotation: 90 },
      { id: 'top', kind: 'triangle', x: 20, y: 2, size: 60, rotation: 0 },
      { id: 'sun', kind: 'circle', x: 78, y: 4, size: 18, rotation: 0 },
      { id: 'ground', kind: 'bar', x: 5, y: 52, size: 90, rotation: 0 },
    ],
  },
];

export interface Piece {
  id: string;
  kind: ShapeKind;
  rotation: number;
}

export const DESIGN_COUNT: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };
const DISTRACTORS: Record<Difficulty, number> = { easy: 0, medium: 2, hard: 2 };
const ALL_KINDS = Object.keys(SHAPES) as ShapeKind[];

export function fits(piece: Piece, slot: Slot): boolean {
  if (piece.kind !== slot.kind) return false;
  const { symmetry } = SHAPES[piece.kind];
  const diff = (((piece.rotation - slot.rotation) % 360) + 360) % 360;
  return diff % symmetry === 0;
}

export function pickDesigns(level: Difficulty, random: () => number): Design[] {
  const pool = level === 'easy' ? DESIGNS.filter((design) => design.slots.length <= 4) : DESIGNS;
  return pick(pool, DESIGN_COUNT[level], random);
}

/** The pieces of a design: matching ones (rotated away from the answer at the advanced level) plus distractors. */
export function piecesFor(design: Design, level: Difficulty, random: () => number): Piece[] {
  const needed = design.slots.map((slot, i) => {
    const turns =
      level === 'hard' && SHAPES[slot.kind].symmetry > 1 ? 1 + Math.floor(random() * 3) : 0;
    return {
      id: `${design.id}-${String(i)}`,
      kind: slot.kind,
      rotation: (slot.rotation + turns * 90) % 360,
    };
  });
  const used = new Set(design.slots.map((slot) => slot.kind));
  const extra = pick(
    ALL_KINDS.filter((kind) => !used.has(kind)),
    DISTRACTORS[level],
    random,
  ).map((kind, i) => ({ id: `${design.id}-x${String(i)}`, kind, rotation: 0 }));
  return shuffle([...needed, ...extra], random);
}
