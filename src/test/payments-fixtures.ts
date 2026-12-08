import type { PaymentLink, PaymentsState, PublicLink, Transaction } from '@/features/payments/types';
import { ORG_ID } from './fixtures';

export const LINK_ID = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0aaa';
/** Endereço de mentira: 43 caracteres base64url, como o Core gera, mas sem relação com nenhum link de verdade. */
export const FAKE_TOKEN = 'x'.repeat(43);
const NOW = '2026-12-08T12:00:00.000Z';

export const paymentsState = (over: Partial<PaymentsState> = {}): PaymentsState => ({
  status: 'NOT_CONFIGURED', provider: null, methods: [], axisTenantId: null, lastError: null, lastValidatedAt: null, pending: [], canConnect: true, webhook: null, version: 1, updatedAt: null, ...over,
});

export const activeState = (over: Partial<PaymentsState> = {}): PaymentsState =>
  paymentsState({ status: 'ACTIVE', provider: 'MERCADO_PAGO', methods: ['PIX', 'BOLETO'], axisTenantId: 'tenant-1', lastValidatedAt: NOW, updatedAt: NOW, ...over });

export const transaction = (over: Partial<Transaction> = {}): Transaction => ({
  id: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0b01', origin: 'link', linkId: LINK_ID, method: 'PIX', status: 'PAID', amountCents: 4990, refundedAmountCents: 0, description: 'Pedido 123', createdAt: NOW, paidAt: NOW, ...over,
});

export const transactionsPage = (items: Transaction[], over: Partial<{ next: string | null; totals: NonNullable<unknown> | null }> = {}) => ({
  items,
  next: null as string | null,
  totals: { receivedCents: 4990, pendingCents: 2000, refundedCents: 500, complete: true, count: items.length },
  period: { from: '2026-11-09T03:00:00.000Z', to: '2026-12-09T02:59:59.999Z' },
  ...over,
});

export const paymentLink = (over: Partial<PaymentLink> = {}): PaymentLink => ({
  id: LINK_ID, orgId: ORG_ID, url: `https://conta.exemplo.test/pagar/${FAKE_TOKEN}`, description: 'Pedido 123', amountCents: 4990, methods: ['PIX', 'BOLETO'], status: 'ACTIVE',
  expiresAt: '2026-12-15T12:00:00.000Z', paidAt: null, refundPending: false, createdVia: 'portal', createdBy: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0001', createdAt: NOW, version: 1, ...over,
});

export const publicLink = (over: Partial<PublicLink> = {}): PublicLink => ({
  org: { name: 'Pastelaria do Zé', logoUrl: null }, description: 'Pedido 123', amountCents: 4990, methods: ['PIX', 'BOLETO'], status: 'ACTIVE', expiresAt: '2099-12-15T12:00:00.000Z', ...over,
});
