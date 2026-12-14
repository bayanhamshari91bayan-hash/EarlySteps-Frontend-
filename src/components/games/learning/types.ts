import type { LucideIcon } from 'lucide-react';

import type { Difficulty, SessionFigure } from '../real/types';

/**
 * The learning games (client revision 2026-12): genuinely interactive activities — coloring,
 * tracing, writing, drag-and-drop, connecting, building, listening — each with one clear skill
 * objective. Product content only: no student data. Saved as an Activity `Slug` exactly like the
 * five real games (`letter-tracing`, `letter-tracing-2`, `letter-tracing-easy`).
 */
export const LEARNING_GAME_SLUGS = [
  // Arabic letters and handwriting
  'letter-coloring',
  'letter-tracing',
  'free-writing',
  'letter-connect',
  'letter-puzzle',
  'missing-letter',
  'letter-sorting',
  'letter-positions',
  'word-factory',
  // Reading and language
  'reading-adventure',
  'word-picture',
  'listen-match',
  'story-order',
  'sentence-rail',
  'reading-comprehension',
  // Mathematics
  'number-tracing',
  'count-connect',
  'smart-market',
  'math-balance',
  'number-bridge',
  'math-rocket',
  'number-line',
  'fraction-pizza',
  'clock-master',
  'shape-builder',
  // Attention, memory and logic
  'hidden-objects',
  'spot-difference',
  'visual-memory',
  'auditory-memory',
  'pattern-complete',
  'memory-panel',
  'traffic-controller',
  'robot-path',
  'shape-rotation',
  'logic-sorting',
  // Prototype (2026-12): a Phaser 2D platformer, isolated in games/letter-adventure.
  'letter-adventure',
  // Number games (2026-12-12): stars, counting sticks, robot workshop.
  'number-stars',
  'sticks-addition',
  'robot-charge',
] as const;
export type LearningGameSlug = (typeof LEARNING_GAME_SLUGS)[number];

export const LEARNING_DOMAINS = ['letters', 'reading', 'math', 'thinking'] as const;
export type LearningDomain = (typeof LEARNING_DOMAINS)[number];

/** How a session is run. Learning games are training today; assessment hides hints and answers. */
export type PlayMode = 'training' | 'assessment';

/** Which kind of evidence a game records (shown to the Specialist as the game's metric). */
export type MetricKind =
  | 'coverage'
  | 'path-accuracy'
  | 'attempts'
  | 'connections'
  | 'placements'
  | 'sequence'
  | 'calculation'
  | 'completion';

export interface LearningGameDefinition {
  kind: 'learning';
  slug: LearningGameSlug;
  domain: LearningDomain;
  name: string;
  /** Short description of the gameplay (Admin template card). */
  tagline: string;
  /** The skill it trains (one line). */
  skill: string;
  /** The educational objective a Specialist can review. */
  objective: string;
  /** How the child plays (drag, trace, colour, connect …). */
  mechanic: string;
  /** The environment the game takes place in. */
  environment: string;
  /** One-line child instruction (start screen + audio). */
  instruction: string;
  /** Levels the game is suitable for (not every game fits every age group). */
  levels: readonly Difficulty[];
  metric: MetricKind;
  /** Kept for the shared player header; never used as the game's illustration. */
  emoji: string;
  icon: LucideIcon;
}

/** One finished session: the figures the child and the adult see on the end screen. */
export interface LearningResult {
  figures: readonly SessionFigure[];
}

/** What every learning game receives. */
export interface LearningGameProps {
  level: Difficulty;
  mode: PlayMode;
  onComplete: (summary: readonly SessionFigure[]) => void;
  /** Injectable for deterministic tests; defaults to `Math.random`. */
  random?: () => number;
}
