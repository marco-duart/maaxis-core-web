import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { configureAuth } from '@/api/client';
import { AuthContext, type AuthStatus } from './auth-context';
import { maaxisAuth, type AuthService } from './maaxis';

/**
 * Guarda se há sessão e liga o cliente da API ao login: o token vai no `Authorization`, um `401` renova uma vez e, se a
 * sessão não se recupera, o cache é limpo e a pessoa volta para a tela de entrada.
 */
export function AuthProvider({ children, service = maaxisAuth }: { children: ReactNode; service?: AuthService }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    let alive = true;
    void service.hasSession().then((signedIn) => alive && setStatus(signedIn ? 'in' : 'out'));
    const stopListening = service.onChange((signedIn) => {
      if (!alive) return;
      if (!signedIn) queryClient.clear(); // nada da pessoa anterior fica na memória
      setStatus(signedIn ? 'in' : 'out');
    });
    configureAuth({
      getAccessToken: () => service.accessToken(),
      renewAccessToken: () => service.renewAccessToken(),
      onSessionLost: () => {
        queryClient.clear();
        void service.clearLocalSession().then(() => service.login());
      },
    });
    return () => {
      alive = false;
      stopListening();
      configureAuth(null);
    };
  }, [service, queryClient]);

  return <AuthContext.Provider value={{ status, service }}>{children}</AuthContext.Provider>;
}
