/** Shared by the initial assessment and the training plan (2026-12-11). */
export interface GameScore {
  /** 0–100. */
  score: number;
  correctCount: number | null;
  totalCount: number | null;
}

const OUT_OF = /^(\d+) من (\d+)$/;
const PERCENT = /^(\d+)٪$/;
const MISTAKE_LABEL = /غير صحيح|أخطاء|في غير مكانها/;

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/**
 * A learning game's score from the figures of its end screen (frontend rule, 2026-12-09 — the
 * games report figures, not one score):
 * - a «a من b» figure (correct out of total) gives a/b; when everything was done (a = b) the
 *   wrong attempts lower it: b / (b + mistakes);
 * - otherwise the mean of its percentages (tracing accuracy, colouring coverage);
 * - otherwise done items against mistakes, or 100 when the round only records that it was done.
 */
export function scoreFromSummary(summary: readonly { label: string; value: string }[]): GameScore {
  const mistakes = summary
    .filter((figure) => MISTAKE_LABEL.test(figure.label))
    .reduce((sum, figure) => sum + (Number.parseInt(figure.value, 10) || 0), 0);
  const outOf = summary.map((figure) => OUT_OF.exec(figure.value)).find((match) => match);
  if (outOf) {
    const correct = Number(outOf[1]);
    const total = Number(outOf[2]);
    if (total === 0) return { score: 100, correctCount: 0, totalCount: 0 };
    const score = correct === total ? (100 * total) / (total + mistakes) : (100 * correct) / total;
    return { score: clamp(score), correctCount: correct, totalCount: total };
  }
  const percents = summary
    .map((figure) => PERCENT.exec(figure.value))
    .flatMap((match) => (match ? [Number(match[1])] : []));
  if (percents.length > 0) {
    const mean = percents.reduce((sum, value) => sum + value, 0) / percents.length;
    return { score: clamp(mean), correctCount: null, totalCount: null };
  }
  const done = summary
    .filter((figure) => !MISTAKE_LABEL.test(figure.label))
    .map((figure) => Number.parseInt(figure.value, 10))
    .find((value) => Number.isFinite(value) && value > 0);
  if (done !== undefined) {
    return {
      score: clamp((100 * done) / (done + mistakes)),
      correctCount: null,
      totalCount: null,
    };
  }
  return { score: 100, correctCount: null, totalCount: null };
}
