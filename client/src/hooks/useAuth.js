import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth.js';
import { clearAuthenticatedSession } from '../auth/sessionBoundary.js';

export function useAuth() {
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    retry: false,
  });
  const logout = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      clearAuthenticatedSession(queryClient);
    },
  });
  return { ...me, user: me.data?.user ?? null, logout };
}
