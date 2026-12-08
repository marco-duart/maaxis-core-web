import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import { keys } from '@/features/portal/queries';
import type { ConnectBody, CreateLinkBody, LinkStatus, TransactionsQuery } from './types';

export const payKeys = {
  state: (orgId: string) => ['org', orgId, 'payments'] as const,
  transactions: (orgId: string, filters: object) => ['org', orgId, 'payments', 'transactions', filters] as const,
  links: (orgId: string, status: string) => ['org', orgId, 'payment-links', status] as const,
  linksAll: (orgId: string) => ['org', orgId, 'payment-links'] as const,
};

/** Estado da conexão do Mercado Pago. Nunca leva credencial. */
export function usePaymentsState(orgId: string, enabled = true) {
  return useQuery({
    queryKey: payKeys.state(orgId), queryFn: () => unwrap(api.GET('/api/v1/orgs/{id}/payments', { params: { path: { id: orgId } } })),
    enabled, staleTime: 0, refetchOnWindowFocus: true, retry: false,
    // conectando leva até 2 minutos: confere de tempos em tempos (sem martelar o servidor)
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 10_000 : false),
  });
}

/** Depois de conectar ou desconectar: o estado, a lista de empresas (`organization.payments`) e as listas de dinheiro mudam. */
function useAfterPaymentsChange(orgId: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([queryClient.invalidateQueries({ queryKey: keys.orgs }), queryClient.invalidateQueries({ queryKey: ['org', orgId, 'payments'] }), queryClient.invalidateQueries({ queryKey: payKeys.linksAll(orgId) })]);
  };
}

export function useConnectPayments(orgId: string) {
  const after = useAfterPaymentsChange(orgId);
  return useMutation({
    mutationFn: (body: ConnectBody) => unwrap(api.PUT('/api/v1/orgs/{id}/payments', { params: { path: { id: orgId } }, body })),
    onSuccess: after,
  });
}

export function useDisconnectPayments(orgId: string) {
  const after = useAfterPaymentsChange(orgId);
  return useMutation({ mutationFn: () => unwrap(api.DELETE('/api/v1/orgs/{id}/payments', { params: { path: { id: orgId } } })), onSuccess: after });
}

export type TransactionFilters = Pick<TransactionsQuery, 'origin' | 'status' | 'from' | 'to'>;

/** Transações em páginas por cursor; os totais vêm só na primeira página. */
export function useTransactions(orgId: string, filters: TransactionFilters, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: payKeys.transactions(orgId, filters),
    queryFn: ({ pageParam }) =>
      unwrap(api.GET('/api/v1/orgs/{id}/payments/transactions', { params: { path: { id: orgId }, query: { ...filters, limit: 50, ...(pageParam ? { cursor: pageParam } : {}) } } })),
    initialPageParam: '',
    getNextPageParam: (last) => last.next ?? undefined,
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePaymentLinks(orgId: string, status: LinkStatus | '', enabled: boolean) {
  return useInfiniteQuery({
    queryKey: payKeys.links(orgId, status),
    queryFn: ({ pageParam }) => unwrap(api.GET('/api/v1/orgs/{id}/payment-links', { params: { path: { id: orgId }, query: { limit: 25, ...(status ? { status } : {}), ...(pageParam ? { cursor: pageParam } : {}) } } })),
    initialPageParam: '',
    getNextPageParam: (last) => last.next ?? undefined,
    enabled,
    retry: false,
    // a situação do link muda sozinha (o cliente paga): ao voltar para a aba a lista é conferida de novo
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}

export function useCreateLink(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateLinkBody) => unwrap(api.POST('/api/v1/orgs/{id}/payment-links', { params: { path: { id: orgId } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: payKeys.linksAll(orgId) }),
  });
}

export function useCancelLink(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => unwrap(api.POST('/api/v1/orgs/{id}/payment-links/{linkId}/cancel', { params: { path: { id: orgId, linkId } } })),
    // `INVALID_STATE` (o cliente pagou no último instante) também pede atualizar a lista, por isso `onSettled`
    onSettled: () => queryClient.invalidateQueries({ queryKey: payKeys.linksAll(orgId) }),
  });
}

export function useRefundLink(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => unwrap(api.POST('/api/v1/orgs/{id}/payment-links/{linkId}/refund', { params: { path: { id: orgId, linkId } } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...payKeys.linksAll(orgId)] }).then(() => queryClient.invalidateQueries({ queryKey: ['org', orgId, 'payments', 'transactions'] })),
  });
}
