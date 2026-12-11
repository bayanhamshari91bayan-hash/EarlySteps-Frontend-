import type { StrokeOutcome } from './TracingBoard';

export interface TraceSummary {
  accuracy: number;
  tries: number;
  accepted: number;
  strokes: number;
}

/** Mean accuracy and tries of one traced letter. */
export function summarizeTrace(outcomes: readonly StrokeOutcome[]): TraceSummary {
  const accepted = outcomes.filter((outcome) => outcome.accepted);
  const accuracy =
    outcomes.length === 0 ? 0 : outcomes.reduce((sum, o) => sum + o.accuracy, 0) / outcomes.length;
  const tries = outcomes.reduce((sum, o) => sum + o.attempts, 0);
  return { accuracy, tries, accepted: accepted.length, strokes: outcomes.length };
}
