import { useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

export function useForgotPassword() {
  return useMutation({ mutationFn: (email: string) => unwrap(api.POST('/api/v1/account/forgot-password', { body: { email } })) });
}

export function useResetPassword() {
  return useMutation({ mutationFn: (body: { token: string; password: string }) => unwrap(api.POST('/api/v1/account/reset-password', { body })) });
}

/**
 * Confirma o e-mail assim que a tela abre. É um `useQuery` (e não um efeito) de propósito: a chave guarda o resultado,
 * então o modo estrito do React e uma volta à aba não gastam o link duas vezes (o segundo envio daria "link usado").
 */
export function useVerifyEmail(token: string) {
  return useQuery({
    queryKey: ['verify-email', token],
    queryFn: async () => {
      await unwrap(api.POST('/api/v1/account/verify-email', { body: { token } }));
      return true as const; // o Core responde 204; o TanStack Query não aceita `undefined` como dado
    },
    enabled: token !== '',
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
