import type { OrgItem } from '@/features/portal/useOrgItem';
import { canManage, type OrgRole } from '@/lib/roles';

/** Quem vê dinheiro da empresa: dono, administrador e a equipe Maaxis em sessão de suporte (o Core confere de novo). */
export const canSeePayments = (role: OrgRole): boolean => canManage(role);
/** Devolver dinheiro é só do dono e do administrador; o suporte não devolve (project.md do Core §14.8). */
export const canRefund = (role: OrgRole): boolean => role === 'OWNER' || role === 'ADMIN';

type Item = Pick<OrgItem, 'entitlement' | 'organization'>;

/** O plano libera conectar o Mercado Pago (`dita.payments`, `mostra-ai.payments` ou `payments.links`). */
export function planAllowsPayments(item: Item): boolean {
  const f = item.entitlement?.features;
  return Boolean(f && (f['payments.links'] || f['dita.payments'] || f['mostra-ai.payments']));
}

/** O plano libera criar links de pagamento. */
export const planAllowsLinks = (item: Item): boolean => Boolean(item.entitlement?.features['payments.links']);

/** Já há conexão (mesmo com erro): quem já conectou continua vendo as transações mesmo que o plano tenha mudado. */
export const hasConnection = (item: Item): boolean => ['PENDING', 'ACTIVE', 'ERROR'].includes(item.organization.payments.status);

/** O item "Recebimentos" tem o selo "Suporte Axis" quando o plano ainda não libera (e não há conexão antiga). */
export const paymentsNeedsSupport = (item: Item): boolean => !planAllowsPayments(item) && !hasConnection(item);
