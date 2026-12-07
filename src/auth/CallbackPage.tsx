import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { EmptyState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { usePageTitle } from '@/lib/usePageTitle';
import { useAuth } from './auth-context';
import { clearFlash } from './flash';
import type { AuthService } from './maaxis';

// O código de entrada só vale uma vez: o modo estrito do React roda o efeito duas vezes e a segunda tentativa falharia.
// Uma promessa por serviço garante um único `completeLogin` por abertura da página.
const pending = new WeakMap<AuthService, Promise<string>>();
const finishOnce = (service: AuthService): Promise<string> => {
  let promise = pending.get(service);
  if (!promise) {
    promise = service.completeLogin();
    pending.set(service, promise);
  }
  return promise;
};

/** `/auth/callback` — a volta da tela de entrada do Core. */
export function CallbackPage() {
  usePageTitle('Entrando');
  const { service } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    finishOnce(service).then(
      (returnTo) => {
        clearFlash();
        if (alive) navigate(returnTo, { replace: true });
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [service, navigate]);

  if (!failed) return <Spinner label="Entrando na sua conta…" />;
  return (
    <EmptyState
      headingLevel={1}
      title="Não deu para entrar"
      description="A entrada foi cancelada ou o link venceu. Tente de novo."
      action={
        <Button size="lg" onClick={() => void service.login('/')} className={css({ mt: '2' })}>
          Entrar de novo
        </Button>
      }
    />
  );
}
