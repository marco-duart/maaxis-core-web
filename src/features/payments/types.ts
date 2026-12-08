import type { components, operations } from '@/api/schema';

type JsonBody<Op extends keyof operations, Status extends number = 200> = operations[Op]['responses'] extends Record<Status, { content: { 'application/json': infer B } }> ? B : never;

/** Estado da conexão do Mercado Pago (`GET /orgs/:id/payments`). */
export type PaymentsState = JsonBody<'getOrgsByIdPayments'>;
export type PaymentsStatus = PaymentsState['status'];
export type ConnectBody = operations['putOrgsByIdPayments']['requestBody']['content']['application/json'];

export type TransactionsPage = JsonBody<'getOrgsByIdPaymentsTransactions'>;
export type Transaction = TransactionsPage['items'][number];
export type TransactionsQuery = NonNullable<operations['getOrgsByIdPaymentsTransactions']['parameters']['query']>;
export type Origin = NonNullable<TransactionsQuery['origin']>;

export type PaymentLink = components['schemas']['PaymentLink'];
export type LinkStatus = PaymentLink['status'];
export type LinkMethod = PaymentLink['methods'][number];
export type CreateLinkBody = operations['postOrgsByIdPaymentLinks']['requestBody']['content']['application/json'];

/** Página pública `/pagar/:token`. */
export type PublicLink = JsonBody<'getPublicPaymentLinksByToken'>;
export type PendingPayment = NonNullable<PublicLink['pending']>;
export type PayBody = operations['postPublicPaymentLinksByTokenPay']['requestBody']['content']['application/json'];
export type PayResult = JsonBody<'postPublicPaymentLinksByTokenPay'>;
