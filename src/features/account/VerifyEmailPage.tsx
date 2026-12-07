import { useSearchParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { usePageTitle } from '@/lib/usePageTitle';
import { AccountCard } from './AccountCard';
import { useVerifyEmail } from './queries';

/** `/verificar-email?token=…` — confirma o e-mail ao abrir o link. */
export function VerifyEmailPage() {
  usePageTitle('Confirmar e-mail');
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const verify = useVerifyEmail(token);

  if (token === '') return <Failed message={friendlyMessage(new ApiError({ status: 400, code: 'INVALID_TOKEN', message: '' }))} />;
  if (verify.isPending) return <Spinner label="Confirmando seu e-mail…" />;
  if (verify.isError) return <Failed message={friendlyMessage(verify.error)} />;
  return (
    <AccountCard title="E-mail confirmado">
      <Notice tone="success">Pronto! Seu e-mail foi confirmado. Já pode voltar ao aplicativo.</Notice>
    </AccountCard>
  );
}

function Failed({ message }: { message: string }) {
  return (
    <AccountCard title="Não deu para confirmar">
      <Notice tone="danger">{message}</Notice>
      <p>Se você já tinha confirmado o e-mail antes, está tudo certo: não precisa fazer mais nada.</p>
    </AccountCard>
  );
}
