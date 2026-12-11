import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/services/api/queryKeys';

import {
  completeAssessment,
  startAssessment,
  submitAnswer,
  submitGameResult,
} from './assessmentApi';

/* Each call changes server state, so they are mutations (never fired on page load). */

export function useStartAssessment() {
  return useMutation({ mutationFn: startAssessment });
}

export function useSubmitAnswer() {
  return useMutation({ mutationFn: submitAnswer });
}

export function useSubmitGameResult() {
  return useMutation({ mutationFn: submitGameResult });
}

export function useCompleteAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: completeAssessment,
    // Staff read the saved result with GET initial-assessment/{childId}/result.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.assessments.all }),
  });
}
