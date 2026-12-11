import { z } from 'zod';

import { getEnv } from '@/config/env';

/**
 * Ready games and ready tests (by slug) the Admin chose for the initial assessment (client
 * revision 2026-12-09).
 * TEMPORARY, this browser only: the assessment API stores categories and questions, not games
 * (`docs/BACKEND_REQUESTS.md` §16), so this choice does not reach the child's assessment yet.
 */
const PREFIX = 'early-step.assessment-games.v1:';
const schema = z.array(z.string());

function key() {
  return PREFIX + getEnv().apiBaseUrl;
}

export function readAssessmentGames(): ReadonlySet<string> {
  try {
    const result = schema.safeParse(JSON.parse(localStorage.getItem(key()) ?? '[]'));
    return new Set(result.success ? result.data : []);
  } catch {
    return new Set();
  }
}

/** Adds or removes one game slug and returns the new selection. */
export function setAssessmentGame(slug: string, include: boolean): ReadonlySet<string> {
  const next = new Set(readAssessmentGames());
  if (include) next.add(slug);
  else next.delete(slug);
  try {
    localStorage.setItem(key(), JSON.stringify([...next]));
  } catch {
    /* Storage denied: the choice lasts for this page only. */
  }
  return next;
}

export function clearAssessmentGames(): void {
  try {
    localStorage.removeItem(key());
  } catch {
    /* Storage denied. */
  }
}
