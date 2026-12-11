import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/services/api/queryKeys';

import {
  answerChildQuestion,
  askChildQuestion,
  deleteChildQuestion,
  fetchChildQuestions,
  updateChildQuestion,
} from './questionsApi';

export function useChildQuestions(childId: string) {
  return useQuery({
    queryKey: queryKeys.childQuestions.byChild(childId),
    queryFn: () => fetchChildQuestions(childId),
    enabled: Boolean(childId),
  });
}

function useRefresh(childId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.childQuestions.byChild(childId) });
}

export function useAskChildQuestion(childId: string) {
  const refresh = useRefresh(childId);
  return useMutation({
    mutationFn: (text: string) => askChildQuestion(childId, text),
    onSuccess: refresh,
  });
}

export function useUpdateChildQuestion(childId: string) {
  const refresh = useRefresh(childId);
  return useMutation({
    mutationFn: ({ questionId, text }: { questionId: string; text: string }) =>
      updateChildQuestion(questionId, text),
    onSuccess: refresh,
  });
}

export interface AnswerInput {
  questionId: string;
  answer: boolean;
  note: string;
}

export function useAnswerChildQuestion(childId: string) {
  const refresh = useRefresh(childId);
  return useMutation({
    mutationFn: ({ questionId, answer, note }: AnswerInput) =>
      answerChildQuestion(questionId, answer, note),
    onSuccess: refresh,
  });
}

export function useDeleteChildQuestion(childId: string) {
  const refresh = useRefresh(childId);
  return useMutation({
    mutationFn: (questionId: string) => deleteChildQuestion(questionId),
    onSuccess: refresh,
  });
}

/** Totals for a tab badge: all questions and the ones still waiting for the teacher. */
export function useChildQuestionCounts(childId: string) {
  const questions = useChildQuestions(childId);
  const list = questions.data ?? [];
  return { total: list.length, pending: list.filter((q) => q.answer == null).length };
}
