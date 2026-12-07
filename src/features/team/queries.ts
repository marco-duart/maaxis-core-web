import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import { keys } from '@/features/portal/queries';

export function useMembers(orgId: string, enabled: boolean) {
  return useQuery({ queryKey: keys.members(orgId), queryFn: async () => (await unwrap(api.GET('/api/v1/orgs/{id}/members', { params: { path: { id: orgId } } }))).items, enabled });
}

export function useInvitations(orgId: string, enabled: boolean) {
  return useQuery({ queryKey: keys.invitations(orgId), queryFn: async () => (await unwrap(api.GET('/api/v1/orgs/{id}/invitations', { params: { path: { id: orgId } } }))).items, enabled });
}

/** Depois de mexer na equipe, recarrega membros e convites (e a lista de empresas, que traz o papel da própria pessoa). */
export function useTeamRefresh(orgId: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([queryClient.invalidateQueries({ queryKey: keys.members(orgId) }), queryClient.invalidateQueries({ queryKey: keys.invitations(orgId) }), queryClient.invalidateQueries({ queryKey: keys.orgs })]);
  };
}

type InviteBody = { email?: string; phone?: string; role: 'ADMIN' | 'MEMBER'; appRoles: Record<string, string> };

export function useInvite(orgId: string) {
  return useMutation({ mutationFn: (body: InviteBody) => unwrap(api.POST('/api/v1/orgs/{id}/invitations', { params: { path: { id: orgId } }, body })) });
}

export function useRevokeInvitation(orgId: string) {
  return useMutation({ mutationFn: (invId: string) => unwrap(api.DELETE('/api/v1/orgs/{id}/invitations/{invId}', { params: { path: { id: orgId, invId } } })) });
}

export function useUpdateMember(orgId: string) {
  return useMutation({
    mutationFn: (input: { userId: string; role?: 'OWNER' | 'ADMIN' | 'MEMBER'; appRoles?: Record<string, string> }) => {
      const { userId, ...body } = input;
      return unwrap(api.PATCH('/api/v1/orgs/{id}/members/{userId}', { params: { path: { id: orgId, userId } }, body }));
    },
  });
}

export function useRemoveMember(orgId: string) {
  return useMutation({ mutationFn: (userId: string) => unwrap(api.DELETE('/api/v1/orgs/{id}/members/{userId}', { params: { path: { id: orgId, userId } } })) });
}
