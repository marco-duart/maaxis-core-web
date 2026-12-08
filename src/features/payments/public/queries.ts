import { useMutation, useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
import { api, unwrap } from '@/api/client';
import type { PayBody } from '../types';

/** O token é segredo do link: só vai no caminho da chamada e na chave de memória do TanStack Query, nunca em log. */
export function usePublicLink(token: string) {
  return useQuery({
    queryKey: ['public-payment-link', token],
    queryFn: () => unwrap(api.GET('/api/v1/public/payment-links/{token}', { params: { path: { token } } })),
    // 404 e 429 não se resolvem repetindo; os demais erros o botão "Tentar de novo" cobre
    retry: false,
    staleTime: 0,
    // quem volta do aplicativo do banco para a aba vê o pagamento já conferido
    refetchOnWindowFocus: true,
    gcTime: 60_000,
  });
}

export function usePay(token: string) {
  return useMutation({ mutationFn: (body: PayBody) => unwrap(api.POST('/api/v1/public/payment-links/{token}/pay', { params: { path: { token } }, body })) });
}

export const isNotFound = (error: unknown): boolean => error instanceof ApiError && (error.status === 404 || error.code === 'NOT_FOUND');
