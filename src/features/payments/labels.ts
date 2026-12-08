import type { LinkMethod, LinkStatus, Origin } from './types';

export const ORIGIN_OPTIONS: ReadonlyArray<{ value: Origin | ''; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'dita', label: 'Dita' },
  { value: 'mostra-ai', label: 'MostraAi' },
  { value: 'link', label: 'Links' },
  { value: 'other', label: 'Outros' },
];

export const ORIGIN_LABEL: Record<Origin, string> = { dita: 'Dita', 'mostra-ai': 'MostraAi', link: 'Link de pagamento', other: 'Outros' };

/** Situação das transações em grupos que o comerciante entende (cada grupo vira vários `status` na consulta). */
export const STATUS_GROUPS: ReadonlyArray<{ value: string; label: string; statuses: string }> = [
  { value: '', label: 'Todas', statuses: '' },
  { value: 'paid', label: 'Pagas', statuses: 'PAID' },
  { value: 'waiting', label: 'Aguardando pagamento', statuses: 'CREATED,PROCESSING,PENDING,AUTHORIZED' },
  { value: 'refunded', label: 'Devolvidas', statuses: 'PARTIALLY_REFUNDED,REFUNDED' },
  { value: 'failed', label: 'Não aprovadas', statuses: 'FAILED,CANCELED,EXPIRED' },
];

const TRANSACTION_STATUS: Record<string, string> = {
  PAID: 'Pago',
  CREATED: 'Aguardando pagamento',
  PROCESSING: 'Aguardando pagamento',
  PENDING: 'Aguardando pagamento',
  AUTHORIZED: 'Aguardando pagamento',
  REFUNDED: 'Devolvido',
  PARTIALLY_REFUNDED: 'Devolvido em parte',
  FAILED: 'Não aprovado',
  CANCELED: 'Cancelado',
  EXPIRED: 'Vencido',
  IN_DISPUTE: 'Em disputa',
  CHARGED_BACK: 'Contestado pelo cliente',
};
export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';
const TRANSACTION_TONE: Record<string, StatusTone> = { PAID: 'success', REFUNDED: 'neutral', PARTIALLY_REFUNDED: 'neutral', FAILED: 'danger', CANCELED: 'neutral', EXPIRED: 'neutral', IN_DISPUTE: 'warning', CHARGED_BACK: 'danger' };

export const transactionStatusLabel = (status: string): string => TRANSACTION_STATUS[status] ?? 'Em análise';
export const transactionStatusTone = (status: string): StatusTone => TRANSACTION_TONE[status] ?? 'warning';

const METHOD: Record<string, string> = { PIX: 'Pix', BOLETO: 'Boleto', CARD: 'Cartão', NUPAY: 'NuPay' };
export const methodLabel = (method: string): string => METHOD[method] ?? 'Outra forma';

const LINK_STATUS: Record<LinkStatus, string> = { ACTIVE: 'Aguardando', PAID: 'Pago', EXPIRED: 'Expirado', CANCELED: 'Cancelado', REFUNDED: 'Devolvido' };
const LINK_TONE: Record<LinkStatus, StatusTone> = { ACTIVE: 'warning', PAID: 'success', EXPIRED: 'neutral', CANCELED: 'neutral', REFUNDED: 'neutral' };

/** Situação do link em português; pago com devolução pedida e ainda não concluída vira "Devolução em andamento". */
export const linkStatusLabel = (status: LinkStatus, refundPending = false): string => (status === 'PAID' && refundPending ? 'Devolução em andamento' : LINK_STATUS[status]);
export const linkStatusTone = (status: LinkStatus, refundPending = false): StatusTone => (status === 'PAID' && refundPending ? 'warning' : LINK_TONE[status]);

export const LINK_METHOD_LABEL: Record<LinkMethod, string> = { PIX: 'Pix', BOLETO: 'Boleto' };
