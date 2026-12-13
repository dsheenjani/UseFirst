import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.js';
import { clearAuthenticatedSession, getSessionEpoch, isCurrentSessionEpoch } from '../auth/sessionBoundary.js';

export function useAuth() {
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    retry: false,
  });
  const logout = useMutation({
    mutationFn: async () => {
      const epoch = getSessionEpoch();
      await authApi.logout();
      return epoch;
    },
    onSuccess: (epoch) => {
      if (isCurrentSessionEpoch(epoch)) clearAuthenticatedSession(queryClient);
    },
  });
  return { ...me, user: me.data?.user ?? null, logout };
}
