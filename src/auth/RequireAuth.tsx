import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Spinner } from '@/design-system/Spinner';
import { useAuth } from './auth-context';
import { clearFlash, peekFlash } from './flash';

/** Guarda das telas do portal: sem sessão, vai para o login do Core (ou para a tela "Você saiu", quando acabou de sair). */
export function RequireAuth() {
  const { status } = useAuth();
  if (status === 'loading') return <Spinner label="Abrindo a sua conta…" />;
  if (status === 'out') return <SignedOut />;
  return <Outlet />;
}

function SignedOut() {
  const { service } = useAuth();
  const location = useLocation();
  const flash = peekFlash();
  const started = useRef(false);
  const goToCoreLogin = !flash || flash.returnTo !== undefined;

  useEffect(() => {
    if (!goToCoreLogin || started.current) return; // o modo estrito roda o efeito duas vezes: um redirecionamento só
    started.current = true;
    const returnTo = flash?.returnTo ?? `${location.pathname}${location.search}`;
    clearFlash();
    void service.login(returnTo);
  }, [goToCoreLogin, flash?.returnTo, location.pathname, location.search, service]);

  if (!goToCoreLogin) return <Navigate to="/entrar" replace />;
  return <Spinner label="Levando você para a tela de entrada…" />;
}
