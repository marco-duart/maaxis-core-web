import { useState } from 'react';
import { useParams } from 'react-router';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { panelId, tabId } from '@/design-system/tab-ids';
import { Tabs } from '@/design-system/Tabs';
import { usePageTitle } from '@/lib/usePageTitle';
import { AppHeader } from './AppHeader';
import { brandStyle } from './brand-color';
import { ExpiredNotice } from './ExpiredNotice';
import { LoginForm } from './LoginForm';
import { useAbort, useInteractionDetails } from './queries';
import { SignupForm } from './SignupForm';

type Tab = 'login' | 'signup';
const TABS = [
  { id: 'login', label: 'Entrar' },
  { id: 'signup', label: 'Criar conta' },
] as const;

/** `/interaction/:uid` — a tela de login que o Core abre quando um app pede a entrada do cliente. */
export function InteractionPage() {
  const { uid = '' } = useParams();
  const details = useInteractionDetails(uid);
  usePageTitle('Entrar');
  if (details.isPending) return <Spinner label="Abrindo a tela de entrada…" />;
  if (details.isError) {
    if (details.error instanceof ApiError && details.error.code === 'INTERACTION_EXPIRED') return <ExpiredNotice />;
    return <ErrorState message={friendlyMessage(details.error)} onRetry={() => void details.refetch()} />;
  }
  const d = details.data;
  return <InteractionScreen uid={uid} initialTab={d.screenHint === 'signup' ? 'signup' : 'login'} loginHint={d.loginHint ?? ''} app={{ displayName: d.client.displayName, logoUrl: d.client.logoUrl, brandColor: d.client.brandColor }} />;
}

interface ScreenProps {
  uid: string;
  initialTab: Tab;
  loginHint: string;
  app: { displayName: string; logoUrl: string | null; brandColor: string };
}

function InteractionScreen({ uid, initialTab, loginHint, app }: ScreenProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [email, setEmail] = useState(loginHint);
  const [notice, setNotice] = useState<string | undefined>();
  const [expired, setExpired] = useState(false);
  // Foco automático só ao abrir a tela e depois do "e-mail já existe"; ao trocar de aba o foco fica na aba (teclado).
  const [focusForm, setFocusForm] = useState(true);
  const abort = useAbort(uid);

  if (expired) return <ExpiredNotice />;

  const changeTab = (next: string) => {
    setNotice(undefined);
    setFocusForm(false);
    setTab(next === 'signup' ? 'signup' : 'login');
  };

  return (
    // as variáveis de cor valem só aqui dentro: o destaque da tela segue a cor do app que pediu a entrada
    <div style={brandStyle(app.brandColor)} className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <Card className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
        <AppHeader displayName={app.displayName} logoUrl={app.logoUrl} />
        <Tabs items={TABS} value={tab} onChange={changeTab} idPrefix="entrada" label="Entrar ou criar conta" />
        <div role="tabpanel" id={panelId('entrada', tab)} aria-labelledby={tabId('entrada', tab)}>
          {tab === 'login' ? (
            <LoginForm key={`login-${email}`} uid={uid} defaultEmail={email} notice={notice} autoFocusField={focusForm} onExpired={() => setExpired(true)} />
          ) : (
            <SignupForm
              uid={uid}
              defaultEmail={email}
              autoFocusField={focusForm}
              onExpired={() => setExpired(true)}
              onEmailTaken={(taken) => {
                setEmail(taken);
                setFocusForm(true);
                setNotice('Já existe uma conta com esse e-mail. Quer entrar?');
                setTab('login');
              }}
            />
          )}
        </div>
      </Card>
      {abort.isError && <Notice tone="danger">{friendlyMessage(abort.error)}</Notice>}
      <Button variant="ghost" onClick={() => abort.mutate()} loading={abort.isPending || abort.isSuccess} className={css({ alignSelf: 'center' })}>
        Cancelar
      </Button>
    </div>
  );
}
