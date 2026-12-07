import type { QueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import { keys } from '@/features/portal/queries';

export interface OwnedOrg {
  id: string;
  name: string;
}

/**
 * Quando o Core recusa a exclusão da conta (`OWNER_MUST_TRANSFER`) ele não diz quais empresas travam. Aqui descobrimos:
 * a empresa trava se a pessoa é a única dona e há mais gente nela. Se não der para consultar a equipe de alguma, ela entra
 * na lista (melhor mostrar a mais do que esconder uma que trava).
 */
export async function orgsNeedingTransfer(queryClient: QueryClient, meId: string, owned: readonly OwnedOrg[]): Promise<OwnedOrg[]> {
  const blocked = await Promise.all(
    owned.map(async (org) => {
      try {
        const { items } = await queryClient.fetchQuery({ queryKey: keys.members(org.id), queryFn: () => unwrap(api.GET('/api/v1/orgs/{id}/members', { params: { path: { id: org.id } } })), staleTime: 0 });
        const others = items.filter((m) => m.status === 'ACTIVE' && m.userId !== meId);
        return others.length > 0 && !others.some((m) => m.role === 'OWNER') ? org : null;
      } catch {
        return org;
      }
    }),
  );
  return blocked.filter((o): o is OwnedOrg => o !== null);
}
