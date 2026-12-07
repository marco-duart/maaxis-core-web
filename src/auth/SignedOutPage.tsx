import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { Notice } from '@/design-system/Notice';
import { usePageTitle } from '@/lib/usePageTitle';
import { useAuth } from './auth-context';
import { clearFlash, peekFlash, type FlashMessage } from './flash';

const TEXT: Record<FlashMessage, { title: string; text: string }> = {
  saiu: { title: 'Você saiu da sua conta', text: 'Até a próxima! Para voltar, é só entrar de novo.' },
  'senha-trocada': { title: 'Senha trocada', text: 'Senha trocada. Entre de novo com a nova senha.' },
  'conta-excluida': { title: 'Sua conta foi excluída', text: 'Sua conta foi excluída. Se mudar de ideia, é possível criar outra.' },
  'sessao-terminou': { title: 'Sua sessão terminou', text: 'Entre de novo para continuar.' },
};

/** `/entrar` — onde a pessoa cai depois de sair, de trocar a senha ou de excluir a conta (o login em si é a tela do Core). */
export function SignedOutPage() {
  usePageTitle('Entrar');
  const { service, status } = useAuth();
  const message = peekFlash()?.message;
  const copy = message ? TEXT[message] : { title: 'Minha conta Maaxis', text: 'Entre para ver seus aplicativos, suas empresas e a sua equipe.' };

  const enter = () => {
    clearFlash();
    void service.login('/');
  };
  const create = () => {
    clearFlash();
    void service.signup('/');
  };

  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '5', textAlign: 'center', alignItems: 'stretch' })}>
      <h1 className={css({ textStyle: 'h1' })}>{copy.title}</h1>
      <Notice tone={message === 'senha-trocada' ? 'success' : 'info'}>{copy.text}</Notice>
      <Button size="lg" fullWidth onClick={enter} loading={status === 'loading'}>
        Entrar
      </Button>
      <Button size="lg" fullWidth variant="secondary" onClick={create}>
        Criar conta grátis
      </Button>
    </Card>
  );
}
