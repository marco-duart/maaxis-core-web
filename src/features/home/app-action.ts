import type { AppInfo } from '@/config/apps';
import type { OrgItem } from '@/features/portal/useOrgItem';
import { canManage } from '@/lib/roles';

const isActiveIn = (item: OrgItem, app: AppInfo['key']): boolean => item.organization.apps.some((a) => a.app === app && a.status === 'ACTIVE');

/** O que o cartão oferece: abrir (app ativo ou que não depende da empresa), ativar (a pessoa administra uma empresa) ou pedir ao dono. */
export type AppAction = { kind: 'open' } | { kind: 'activate'; to: string } | { kind: 'ask-owner' };

export function appAction(app: AppInfo, orgs: readonly OrgItem[]): AppAction {
  if (!app.access) return { kind: 'open' }; // Rasttro: o clube vive no próprio app
  if (orgs.some((o) => isActiveIn(o, app.key))) return { kind: 'open' };
  const managed = orgs.find((o) => canManage(o.membership.role));
  if (managed) return { kind: 'activate', to: `/empresas/${managed.organization.id}/aplicativos` };
  if (orgs.length === 0) return { kind: 'activate', to: '/empresas/nova' };
  return { kind: 'ask-owner' };
}
