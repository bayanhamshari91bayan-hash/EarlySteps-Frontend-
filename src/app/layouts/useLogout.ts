import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { ROUTE_PATHS } from '@/constants/routes';
import { useSessionStore } from '@/services/session';

/**
 * Local logout: the backend has no logout/revoke endpoint, so the token is dropped from storage
 * and every cached query is cleared (no data from this account survives for the next one).
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const signOut = useSessionStore((state) => state.signOut);
  const navigate = useNavigate();
  return () => {
    signOut();
    queryClient.clear();
    void navigate(ROUTE_PATHS.login, { replace: true });
  };
}
