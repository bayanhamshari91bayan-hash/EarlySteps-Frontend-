import type { ChoiceQuestionType } from '@/components/players';

import type { LearningDomain } from '../learning';

/**
 * Ready tests written in the code. Client request 2026-12-12: every test question is removed from
 * the frontend code; tests are created by the Admin (content management) and saved on the server.
 * The list is empty, so the admin pages offer no ready tests and an initial assessment that still
 * names one of the old slugs skips it (`resolveAssessmentGame` → null). The old content is kept
 * outside the project (removed-2026-12-10/test-questions-2026-12-12).
 */
export interface ReadyOption {
  text: string;
  isCorrect: boolean;
  /** Sequence only: the option's place in the right order (1 = first). */
  correctOrder: number | null;
}

export interface ReadyQuestion {
  text: string;
  type: ChoiceQuestionType;
  options: readonly ReadyOption[];
}

export interface ReadyTest {
  slug: string;
  domain: LearningDomain;
  title: string;
  description: string;
  questions: readonly ReadyQuestion[];
}

export const READY_TESTS: readonly ReadyTest[] = [];

/** The ready tests of one game group (none since 2026-12-12). */
export function readyTestsFor(domain: LearningDomain | null): readonly ReadyTest[] {
  return domain ? READY_TESTS.filter((test) => test.domain === domain) : [];
}

/** The ready test with this slug, if any (none since 2026-12-12). */
export function readyTestFor(slug: string): ReadyTest | null {
  return READY_TESTS.find((test) => test.slug === slug) ?? null;
}
