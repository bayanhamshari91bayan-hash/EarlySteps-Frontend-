import { z } from 'zod';

import { httpClient } from '@/services/http/httpClient';

import { childQuestionSchema, type ChildQuestion } from '../schemas/question';

/**
 * Specialist → teacher yes/no questions (client revision 2026-12-11, backend
 * `ChildQuestionsController`): the child's specialist and teacher read the list; the specialist
 * adds, edits (an edited question waits for a new answer) and deletes; the teacher answers
 * «نعم» / «لا» with an optional note and may change it.
 * NOT LIVE-VERIFIED: needs the backend publish and the `AddChildTeacherQuestions` migration.
 */
const BASE = 'ChildQuestions';

export async function fetchChildQuestions(childId: string): Promise<ChildQuestion[]> {
  const { data } = await httpClient.get<unknown>(`${BASE}/children/${encodeURIComponent(childId)}`);
  return z.array(childQuestionSchema).parse(data);
}

export async function askChildQuestion(childId: string, text: string): Promise<void> {
  await httpClient.post(`${BASE}/children/${encodeURIComponent(childId)}`, { text });
}

export async function updateChildQuestion(questionId: string, text: string): Promise<void> {
  await httpClient.put(`${BASE}/${encodeURIComponent(questionId)}`, { text });
}

export async function answerChildQuestion(
  questionId: string,
  answer: boolean,
  note: string,
): Promise<void> {
  await httpClient.put(`${BASE}/${encodeURIComponent(questionId)}/answer`, {
    answer,
    note: note || null,
  });
}

export async function deleteChildQuestion(questionId: string): Promise<void> {
  await httpClient.delete(`${BASE}/${encodeURIComponent(questionId)}`);
}
