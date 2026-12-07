import { useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import { navigation } from '@/lib/navigation';

export function useInteractionDetails(uid: string) {
  return useQuery({
    queryKey: ['interaction', uid],
    queryFn: () => unwrap(api.GET('/interaction/{uid}/api/details', { params: { path: { uid } } })),
    staleTime: Infinity, // a interação não muda enquanto a tela está aberta; recarregar só atrapalharia o que a pessoa digitou
    retry: false,
  });
}

/** Sucesso devolve `{ redirectTo }`: a página sai daqui (volta ao app). Não há "depois" para a tela cuidar. */
const leave = ({ redirectTo }: { redirectTo: string }) => navigation.assign(redirectTo);

export function useLogin(uid: string) {
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => unwrap(api.POST('/interaction/{uid}/api/login', { params: { path: { uid } }, body })),
    onSuccess: leave,
  });
}

export interface SignupBody {
  name: string;
  email: string;
  password: string;
  phone: string | null;
}

export function useSignup(uid: string) {
  return useMutation({
    mutationFn: (body: SignupBody) => unwrap(api.POST('/interaction/{uid}/api/signup', { params: { path: { uid } }, body: { ...body, acceptTerms: true } })),
    onSuccess: leave,
  });
}

export function useAbort(uid: string) {
  return useMutation({
    mutationFn: () => unwrap(api.POST('/interaction/{uid}/api/abort', { params: { path: { uid } } })),
    onSuccess: leave,
  });
}
