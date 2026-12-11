import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useSessionStore, type Session } from '@/services/session';

import {
  changePassword,
  login,
  registerParent,
  requestPasswordReset,
  resetPassword,
  type LoginInput,
} from './authApi';

/**
 * Checks the credentials and loads the user. The session is not stored yet: the login page
 * shows its success dialog first and then calls `useCompleteLogin` (a stored session would
 * make the signed-in redirect skip the dialog).
 */
export function useLoginMutation() {
  return useMutation({ mutationFn: (input: LoginInput) => login(input) });
}

/** Stores the session. Any cached data from a previous account is dropped first. */
export function useCompleteLogin() {
  const queryClient = useQueryClient();
  const signIn = useSessionStore((state) => state.signIn);
  return useCallback(
    (session: Session, remember: boolean) => {
      queryClient.clear();
      signIn(session, remember);
    },
    [queryClient, signIn],
  );
}

export function useRegisterMutation() {
  return useMutation({ mutationFn: registerParent });
}

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: requestPasswordReset });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: resetPassword });
}

export function useChangePasswordMutation() {
  return useMutation({ mutationFn: changePassword });
}
