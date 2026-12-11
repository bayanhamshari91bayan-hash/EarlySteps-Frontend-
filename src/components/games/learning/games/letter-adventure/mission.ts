import type { PlayMode } from '@/components/games/learning/types';

import { LETTER_DOTS, letterName, similarLetters, type MissionSpec } from './content';

/**
 * The educational rules of one mission, kept apart from the Phaser world so they can be tested
 * and reasoned about on their own: which letter comes next, what counts as correct, wrong or out
 * of order, the gentle feedback text, and the educational measures (never the platforming).
 */

export type CollectOutcome =
  | { kind: 'correct'; index: number; complete: boolean }
  | { kind: 'out-of-order'; expected: string }
  | { kind: 'wrong'; expected: string; similar: boolean }
  | { kind: 'ignored' };

export type DoorOutcome = 'correct' | 'wrong' | 'locked';

export interface MissionMetrics {
  correctLetters: number;
  incorrectLetters: number;
  wordsCompleted: number;
  attempts: number;
  hintsUsed: number;
  wrongDoors: number;
}

export const EMPTY_METRICS: MissionMetrics = {
  correctLetters: 0,
  incorrectLetters: 0,
  wordsCompleted: 0,
  attempts: 0,
  hintsUsed: 0,
  wrongDoors: 0,
};

export function addMetrics(a: MissionMetrics, b: MissionMetrics): MissionMetrics {
  return {
    correctLetters: a.correctLetters + b.correctLetters,
    incorrectLetters: a.incorrectLetters + b.incorrectLetters,
    wordsCompleted: a.wordsCompleted + b.wordsCompleted,
    attempts: a.attempts + b.attempts,
    hintsUsed: a.hintsUsed + b.hintsUsed,
    wrongDoors: a.wrongDoors + b.wrongDoors,
  };
}

export interface SlotView {
  letter: string;
  filled: boolean;
  given: boolean;
  next: boolean;
}

export class MissionRun {
  readonly spec: MissionSpec;
  private readonly filled: boolean[];
  private metrics: MissionMetrics = { ...EMPTY_METRICS };
  private exited = false;

  constructor(spec: MissionSpec) {
    this.spec = spec;
    this.filled = spec.given.map(Boolean);
  }

  /** Index of the next letter to collect (reading order, right to left), or null when done. */
  get next(): number | null {
    const index = this.filled.findIndex((done) => !done);
    return index < 0 ? null : index;
  }

  get nextLetter(): string | null {
    const index = this.next;
    return index === null ? null : (this.spec.letters[index] ?? null);
  }

  get wordComplete(): boolean {
    return this.next === null;
  }

  /** The door opens when the word is complete; hard missions then ask the child to read the signs. */
  get finished(): boolean {
    return this.exited;
  }

  get slots(): SlotView[] {
    const next = this.next;
    return this.spec.letters.map((letter, index) => ({
      letter,
      filled: this.filled[index] ?? false,
      given: this.spec.given[index] ?? false,
      next: index === next,
    }));
  }

  /** Letters still to be collected, in order (with repeats). */
  get remaining(): string[] {
    return this.spec.letters.filter((_, index) => !this.filled[index]);
  }

  collect(letter: string): CollectOutcome {
    const index = this.next;
    if (index === null) return { kind: 'ignored' };
    const expected = this.spec.letters[index] ?? '';
    this.metrics.attempts += 1;
    if (letter === expected) {
      this.filled[index] = true;
      this.metrics.correctLetters += 1;
      const complete = this.wordComplete;
      if (complete) this.metrics.wordsCompleted += 1;
      return { kind: 'correct', index, complete };
    }
    this.metrics.incorrectLetters += 1;
    if (this.remaining.includes(letter)) return { kind: 'out-of-order', expected };
    return {
      kind: 'wrong',
      expected,
      similar: similarLetters(expected).includes(letter),
    };
  }

  chooseDoor(label: string | null): DoorOutcome {
    if (!this.wordComplete) return 'locked';
    const exit = this.spec.exit;
    if (!exit || label === exit.correct) {
      this.exited = true;
      return 'correct';
    }
    this.metrics.wrongDoors += 1;
    return 'wrong';
  }

  useHint(): void {
    this.metrics.hintsUsed += 1;
  }

  get measures(): MissionMetrics {
    return { ...this.metrics };
  }
}

function named(letter: string): string {
  return `«${letter}» (${letterName(letter)})`;
}

/**
 * Gentle, educational feedback. Training explains the difference (dots, order); assessment only
 * says it is not this letter, without revealing the answer. Never a penalty or a scary message.
 */
export function feedbackFor(outcome: CollectOutcome, letter: string, mode: PlayMode): string {
  switch (outcome.kind) {
    case 'correct':
      return outcome.complete ? 'أحسنت! اكتملت الكلمة.' : `أحسنت! هذا حرف ${named(letter)}.`;
    case 'out-of-order':
      return mode === 'training'
        ? `حرف ${named(letter)} في الكلمة، لكن نبدأ بحرف ${named(outcome.expected)} أولًا.`
        : 'هذا الحرف يأتي لاحقًا. ابحث عن الحرف الذي قبله.';
    case 'wrong': {
      if (mode !== 'training') return 'ليس هذا الحرف. جرّب حرفًا آخر.';
      const mine = LETTER_DOTS[letter];
      const theirs = LETTER_DOTS[outcome.expected];
      if (outcome.similar && mine && theirs) {
        return `هذا حرف ${named(letter)}: ${mine}. نبحث عن ${named(outcome.expected)}: ${theirs}.`;
      }
      return `هذا حرف ${named(letter)}. نبحث عن حرف ${named(outcome.expected)}.`;
    }
    case 'ignored':
      return '';
  }
}

/** Progressive hints (training mode): 1 name the letter, 2 point to it, 3 bring it closer. */
export const MAX_HINT_LEVEL = 3;

export function hintText(level: number, expected: string | null): string {
  if (!expected) return 'اذهب إلى الباب المفتوح.';
  if (level <= 1)
    return `الحرف التالي هو ${named(expected)}. ${LETTER_DOTS[expected] ? `شكله: ${LETTER_DOTS[expected]}.` : ''}`.trim();
  if (level === 2) return `اتبع السهم الأصفر إلى حرف ${named(expected)}.`;
  return `اقترب حرف ${named(expected)} منك. التقطه!`;
}
