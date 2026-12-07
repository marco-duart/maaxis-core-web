import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

/** Termos de Uso e Privacidade vigentes (público). Falhou? A tela segue sem os links, não trava o cadastro. */
export function useLegalDocuments() {
  return useQuery({
    queryKey: ['legal', 'active'],
    queryFn: () => unwrap(api.GET('/api/v1/legal/active')),
    staleTime: 10 * 60_000,
    retry: false,
  });
}
