import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

export const keys = {
  me: ['me'] as const,
  orgs: ['me', 'orgs'] as const,
  org: (id: string) => ['org', id] as const,
  members: (id: string) => ['org', id, 'members'] as const,
  invitations: (id: string) => ['org', id, 'invitations'] as const,
  supportSessions: (id: string) => ['org', id, 'support-sessions'] as const,
  sessions: ['me', 'sessions'] as const,
};

/** A pessoa logada (nome, e-mail, se confirmou o e-mail, papel de plataforma). */
export function useMe() {
  return useQuery({ queryKey: keys.me, queryFn: () => unwrap(api.GET('/api/v1/me')) });
}

/** Empresas da pessoa, com o papel dela, o plano e se o dono já aceitou os Termos da empresa. */
export function useMyOrgs() {
  return useQuery({ queryKey: keys.orgs, queryFn: async () => (await unwrap(api.GET('/api/v1/me/orgs'))).items });
}
