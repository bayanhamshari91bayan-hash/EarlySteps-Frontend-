import type { ChoiceQuestionType } from '@/components/players';

/**
 * Initial assessment as returned by `POST initial-assessment/{childId}/start` (verified live:
 * `{ assessmentId, categories: [{ id, name, order, questions[] }] }`).
 */
export type AssessmentQuestionType = ChoiceQuestionType;

export interface AssessmentOption {
  id: string;
  text: string;
  imageUrl: string | null;
}

export interface AssessmentQuestion {
  id: string;
  text: string;
  imageUrl: string | null;
  /** Unknown types are kept as null and treated as not answerable. */
  type: AssessmentQuestionType | null;
  options: readonly AssessmentOption[];
  isLocalContent?: boolean;
  /** Category/section title when the response provides one. */
  sectionTitle: string | null;
  /** Id of the category the question was sent under (live: `categories[].id`). */
  categoryId: string | null;
}

/** A category of the initial assessment (`GET initial-assessment/categories`). */
export interface AssessmentCategory {
  id: string;
  name: string;
  /** Only when the server sends one (it does not today). */
  description: string | null;
  iconUrl: string | null;
}

/**
 * A ready game or ready test (code slug) chosen for a category (backend change 2026-12-09:
 * `categories[].games: [{ categoryId, gameSlug, order }]` in the start response).
 */
export interface AssessmentGameItem {
  categoryId: string;
  categoryName: string | null;
  slug: string;
}

export interface StartedAssessment {
  assessmentId: string;
  questions: readonly AssessmentQuestion[];
  /** Played after the questions; empty on a server without the games change. */
  games: readonly AssessmentGameItem[];
}

/** What a played game sends (`POST initial-assessment/{id}/games/{slug}/result`). */
export interface GameResultInput {
  assessmentId: string;
  categoryId: string;
  slug: string;
  /** 0–100. */
  score: number;
  correctCount: number | null;
  totalCount: number | null;
  durationSeconds: number;
  /** The child's answer per question (tests) or the end figures (games) — 2026-12-11. */
  answers: readonly AssessmentGameAnswer[];
}

/** One row of `answers` (backend 2026-12-11, stored as `AnswersJson`). */
export interface AssessmentGameAnswer {
  prompt: string;
  childAnswer: string | null;
  correctAnswer: string | null;
  isCorrect: boolean | null;
}
