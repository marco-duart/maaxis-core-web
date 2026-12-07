import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { clearFlash, peekFlash } from '@/auth/flash';
import { useToastStore } from '@/stores/toast.store';
import { orgItem, user } from '@/test/fixtures';
import { fakeAuth } from '@/test/auth';
import { jsonResponse, mockApi, noContent, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => {
  clearFlash();
  useToastStore.setState({ toasts: [] });
});

const sessions = [
  { id: 's-1', app: 'Minha conta Maaxis', createdAt: '2026-12-07T12:00:00.000Z', lastUsedAt: '2026-12-07T12:30:00.000Z', current: true },
  { id: 's-2', app: 'dita-mobile', createdAt: '2026-12-01T09:00:00.000Z', lastUsedAt: '2026-12-06T18:00:00.000Z', current: false },
];

function setup(extra: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    'GET /api/v1/me': () => jsonResponse(user()),
    'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem()] }),
    'GET /api/v1/me/sessions': () => jsonResponse({ items: sessions }),
    ...extra,
  });
}

async function fill(user_: ReturnType<typeof userEvent.setup>, current = 'senha-antiga-1', next = 'senha-nova-123', confirm = next) {
  await user_.type(await screen.findByLabelText('Senha atual'), current);
  await user_.type(screen.getByLabelText('Senha nova'), next);
  await user_.type(screen.getByLabelText('Repita a senha nova'), confirm);
  await user_.click(screen.getByRole('button', { name: 'Trocar a senha' }));
}

describe('trocar a senha', () => {
  it('depois do 204 esquece a sessão local (sem chamar o logout do Core) e volta para o login com o aviso', async () => {
    const api = setup({ 'POST /api/v1/me/password': () => noContent() });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca', auth });
    await fill(user_);
    expect(await screen.findByText('Senha trocada. Entre de novo com a nova senha.')).toBeInTheDocument();
    expect(api.last('POST /api/v1/me/password')?.body).toEqual({ currentPassword: 'senha-antiga-1', newPassword: 'senha-nova-123' });
    expect(auth.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(auth.logout).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('as senhas novas precisam ser iguais e o Core nem é chamado', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await fill(user_, 'senha-antiga-1', 'senha-nova-123', 'outra-coisa-999');
    expect(await screen.findByText('As senhas não são iguais.')).toBeInTheDocument();
    expect(api.count('POST /api/v1/me/password')).toBe(0);
  });

  it('senha curta é recusada antes de chamar o Core', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await fill(user_, 'senha-antiga-1', 'curta');
    expect(await screen.findByText('Use pelo menos 8 caracteres.', { selector: '[role="alert"], p' })).toBeInTheDocument();
    expect(api.count('POST /api/v1/me/password')).toBe(0);
  });

  it('senha atual errada: mensagem simples, continua logado', async () => {
    setup({ 'POST /api/v1/me/password': () => problem(401, 'INVALID_CREDENTIALS') });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca', auth });
    await fill(user_);
    expect(await screen.findByText('Senha atual não confere.')).toBeInTheDocument();
    expect(auth.clearLocalSession).not.toHaveBeenCalled();
  });

  it('muitas tentativas: pede para esperar 15 minutos', async () => {
    setup({ 'POST /api/v1/me/password': () => problem(429, 'RATE_LIMITED') });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await fill(user_);
    expect(await screen.findByText('Muitas tentativas. Espere 15 minutos.')).toBeInTheDocument();
  });

  it('conta sem senha: leva para criar a senha pelo e-mail', async () => {
    setup({ 'POST /api/v1/me/password': () => problem(422, 'UNPROCESSABLE', { detail: 'Esta conta não tem senha.' }) });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await fill(user_);
    const link = await screen.findByRole('link', { name: 'Criar senha pelo e-mail' });
    expect(link).toHaveAttribute('href', '/esqueci-senha');
  });
});

describe('aparelhos conectados', () => {
  it('lista os aparelhos e marca o deste navegador', async () => {
    setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await screen.findByRole('button', { name: 'Sair deste aparelho: dita-mobile' });
    const items = screen.getAllByRole('listitem');
    const current = items.find((li) => li.textContent?.includes('Minha conta Maaxis'));
    expect(current).toHaveTextContent('Este aparelho');
    expect(items.find((li) => li.textContent?.includes('dita-mobile'))).not.toHaveTextContent('Este aparelho');
  });

  it('encerrar outro aparelho: confirma, chama o Core e avisa o prazo', async () => {
    const api = setup({ 'DELETE /api/v1/me/sessions/s-2': () => noContent() });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca' });
    await user_.click(await screen.findByRole('button', { name: 'Sair deste aparelho: dita-mobile' }));
    expect(api.count('DELETE /api/v1/me/sessions/s-2')).toBe(0);
    await user_.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sair' }));
    expect(await screen.findByText('Pronto. Pode levar até 15 minutos para sair do outro aparelho.')).toBeInTheDocument();
    expect(api.count('DELETE /api/v1/me/sessions/s-2')).toBe(1);
  });

  it('encerrar este aparelho é sair do portal: volta para o login com "Você saiu"', async () => {
    setup({ 'DELETE /api/v1/me/sessions/s-1': () => noContent() });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/seguranca', auth });
    await user_.click(await screen.findByRole('button', { name: 'Sair deste aparelho: Minha conta Maaxis (este aparelho)' }));
    await user_.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sair' }));
    expect(await screen.findByText('Você saiu da sua conta')).toBeInTheDocument();
    expect(auth.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(auth.logout).not.toHaveBeenCalled();
    expect(peekFlash()).toEqual({ message: 'saiu' });
  });
});
