import type { ChoiceAnswer } from '@/components/players';
import {
  LEARNING_GAMES,
  readyTestFor,
  type LearningGameDefinition,
  type ReadyTest,
} from '@/components/games';

import type { AssessmentGameAnswer, AssessmentGameItem, AssessmentQuestion } from '../types';

/** What a chosen slug plays: a ready learning game, a ready test, or nothing known. */
export type ResolvedAssessmentGame =
  { kind: 'game'; game: LearningGameDefinition } | { kind: 'test'; test: ReadyTest } | null;

export function resolveAssessmentGame(slug: string): ResolvedAssessmentGame {
  const test = readyTestFor(slug);
  if (test) return { kind: 'test', test };
  const game = (LEARNING_GAMES as Readonly<Record<string, LearningGameDefinition | undefined>>)[
    slug
  ];
  return game ? { kind: 'game', game } : null;
}

export const gameItemKey = (item: AssessmentGameItem) => `${item.categoryId}/${item.slug}`;

export { scoreFromSummary, type GameScore } from '@/components/games';

const questionId = (slug: string, index: number) => `${slug}:q${String(index + 1)}`;
const optionId = (slug: string, question: number, option: number) =>
  `${questionId(slug, question)}:o${String(option + 1)}`;

/** A ready test's questions in the assessment runner's shape (ids made from the slug). */
export function readyTestQuestions(
  test: ReadyTest,
  item: AssessmentGameItem,
): AssessmentQuestion[] {
  return test.questions.map((question, index) => ({
    id: questionId(test.slug, index),
    text: question.text,
    imageUrl: null,
    type: question.type,
    options: question.options.map((option, optionIndex) => ({
      id: optionId(test.slug, index, optionIndex),
      text: option.text,
      imageUrl: null,
    })),
    sectionTitle: test.title,
    categoryId: item.categoryId,
  }));
}

/** Whether an answer to a ready test question is right, with the same rules as the backend. */
export function isReadyAnswerCorrect(test: ReadyTest, answer: ChoiceAnswer): boolean {
  const index = test.questions.findIndex(
    (_question, position) => questionId(test.slug, position) === answer.questionId,
  );
  const question = test.questions[index];
  if (!question) return false;
  const ids = question.options.map((_option, optionIndex) =>
    optionId(test.slug, index, optionIndex),
  );
  if ('selectedOptionId' in answer) {
    return question.options[ids.indexOf(answer.selectedOptionId)]?.isCorrect === true;
  }
  if ('selectedOptionIds' in answer) {
    const correct = ids.filter((_id, optionIndex) => question.options[optionIndex]?.isCorrect);
    return (
      answer.selectedOptionIds.length === correct.length &&
      correct.every((id) => answer.selectedOptionIds.includes(id))
    );
  }
  const expected = ids
    .map((id, optionIndex) => ({ id, order: question.options[optionIndex]?.correctOrder ?? 0 }))
    .sort((a, b) => a.order - b.order)
    .map((entry) => entry.id);
  return (
    answer.orderedOptionIds.length === expected.length &&
    expected.every((id, position) => answer.orderedOptionIds[position] === id)
  );
}

const joinTexts = (texts: readonly string[]) => (texts.length > 0 ? texts.join('، ') : null);

/**
 * The child's answer to a ready test question as a saved row (2026-12-11): the question, the
 * chosen option(s) in the child's order, the correct option(s) and the verdict.
 */
export function readyAnswerRow(test: ReadyTest, answer: ChoiceAnswer): AssessmentGameAnswer | null {
  const index = test.questions.findIndex(
    (_question, position) => questionId(test.slug, position) === answer.questionId,
  );
  const question = test.questions[index];
  if (!question) return null;
  const textOf = (id: string) => {
    const optionIndex = question.options.findIndex(
      (_option, position) => optionId(test.slug, index, position) === id,
    );
    return question.options[optionIndex]?.text ?? '';
  };
  let chosen: string[];
  if ('selectedOptionId' in answer) chosen = [textOf(answer.selectedOptionId)];
  else if ('selectedOptionIds' in answer) chosen = answer.selectedOptionIds.map(textOf);
  else chosen = answer.orderedOptionIds.map(textOf);
  const correct =
    question.type === 'Sequence'
      ? [...question.options]
          .sort((a, b) => (a.correctOrder ?? 0) - (b.correctOrder ?? 0))
          .map((option) => option.text)
      : question.options.filter((option) => option.isCorrect).map((option) => option.text);
  return {
    prompt: question.text,
    childAnswer: joinTexts(chosen.filter(Boolean)),
    correctAnswer: joinTexts(correct),
    isCorrect: isReadyAnswerCorrect(test, answer),
  };
}

/** A learning game's end figures as saved rows (games have rounds, not chosen answers). */
export function summaryRows(
  summary: readonly { label: string; value: string }[],
): AssessmentGameAnswer[] {
  return summary.map((figure) => ({
    prompt: figure.label,
    childAnswer: figure.value,
    correctAnswer: null,
    isCorrect: null,
  }));
}
