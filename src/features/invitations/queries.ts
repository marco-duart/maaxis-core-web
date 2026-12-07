import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

export function useInvitationPreview(token: string) {
  return useQuery({
    queryKey: ['invitation', token],
    queryFn: () => unwrap(api.GET('/api/v1/invitations/{token}', { params: { path: { token } } })),
    retry: false,
    staleTime: 60_000,
  });
}
