import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { fakeAuth } from '@/test/auth';
import { renderWithProviders } from '@/test/render';
import { mockApi, problem } from '@/test/mock-api';
import { CallbackPage } from './CallbackPage';
import { clearFlash, peekFlash, setFlash } from './flash';
import { SignedOutPage } from './SignedOutPage';

afterEach(() => clearFlash());

describe('volta do login (/auth/callback)', () => {
  const open = (auth = fakeAuth()) =>
    renderWithProviders(
      <Routes>
        <Route path="/auth/callback" element={<CallbackPage />} />
        <Route path="/perfil" element={<p>Tela do perfil</p>} />
        <Route path="/" element={<p>Tela inicial</p>} />
      </Routes>,
      { route: '/auth/callback?code=x&state=y', auth, strict: true },
    );

  it('conclui o login uma única vez (mesmo em modo estrito) e vai para onde a pessoa estava', async () => {
    const auth = fakeAuth();
    auth.completeLogin.mockResolvedValue('/perfil');
    open(auth);
    expect(await screen.findByText('Tela do perfil')).toBeInTheDocument();
    expect(auth.completeLogin).toHaveBeenCalledTimes(1); // o código de entrada só vale uma vez
  });

  it('login cancelado ou vencido: mensagem e botão para tentar de novo', async () => {
    const auth = fakeAuth();
    auth.completeLogin.mockRejectedValue(new Error('access_denied'));
    const user = userEvent.setup();
    open(auth);
    expect(await screen.findByRole('heading', { level: 1, name: 'Não deu para entrar' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Entrar de novo' }));
    expect(auth.login).toHaveBeenCalledWith('/');
  });
});

describe('tela "Você saiu" (/entrar)', () => {
  const open = (auth = fakeAuth({ signedIn: false })) => renderWithProviders(<SignedOutPage />, { route: '/entrar', auth });

  it.each([
    ['saiu', 'Você saiu da sua conta', 'Até a próxima!'],
    ['senha-trocada', 'Senha trocada', 'Senha trocada. Entre de novo com a nova senha.'],
    ['conta-excluida', 'Sua conta foi excluída', 'Sua conta foi excluída.'],
  ] as const)('recado %s', (message, title, text) => {
    setFlash({ message });
    open();
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(text);
  });

  it('"Entrar" apaga o recado e leva à tela de entrada do Core; "Criar conta grátis" abre na aba de cadastro', async () => {
    setFlash({ message: 'saiu' });
    const auth = fakeAuth({ signedIn: false });
    const user = userEvent.setup();
    open(auth);
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(auth.login).toHaveBeenCalledWith('/');
    expect(peekFlash()).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
    expect(auth.signup).toHaveBeenCalledWith('/');
  });
});

describe('sessão perdida', () => {
  it('um 401 sem como renovar limpa a memória e manda entrar de novo', async () => {
    mockApi({ 'GET /api/v1/me': () => problem(401, 'UNAUTHENTICATED') });
    const auth = fakeAuth();
    renderWithProviders(<App />, { route: '/perfil', auth });
    await waitFor(() => expect(auth.clearLocalSession).toHaveBeenCalled());
    await waitFor(() => expect(auth.login).toHaveBeenCalled());
    expect(auth.renewAccessToken).toHaveBeenCalledTimes(1); // tenta renovar uma vez antes de desistir
  });
});
