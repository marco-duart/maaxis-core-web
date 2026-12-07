import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { clearFlash, peekFlash } from '@/auth/flash';
import * as download from '@/features/privacy/download';
import { useToastStore } from '@/stores/toast.store';
import { fakeAuth } from '@/test/auth';
import { membership, ME_ID, ORG_ID, orgItem, user } from '@/test/fixtures';
import { jsonResponse, mockApi, noContent, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => {
  clearFlash();
  useToastStore.setState({ toasts: [] });
});

const OTHER_ORG = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f9999';
const THIRD_ORG = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f8888';
const other = (role: 'OWNER' | 'ADMIN' | 'MEMBER') => membership({ id: `m-${role}`, userId: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0002', role });

function setup(extra: Parameters<typeof mockApi>[0] = {}, items = [orgItem()]) {
  return mockApi({ 'GET /api/v1/me': () => jsonResponse(user()), 'GET /api/v1/me/orgs': () => jsonResponse({ items }), ...extra });
}
const open = (auth = fakeAuth()) => renderWithProviders(<App />, { route: '/privacidade', auth });

describe('baixar os dados', () => {
  it('pede o arquivo ao Core e entrega como .json', async () => {
    const save = vi.spyOn(download, 'saveJsonFile').mockImplementation(() => undefined);
    const data = { generatedAt: '2026-12-07T12:00:00.000Z', account: { name: 'Ana Souza' }, organizations: [], consents: [], sessions: [] };
    setup({ 'GET /api/v1/me/export': () => jsonResponse(data) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Baixar os meus dados' }));
    expect(await screen.findByText('Pronto! O arquivo com os seus dados foi baixado.')).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith(expect.stringMatching(/^meus-dados-maaxis-\d{4}-\d{2}-\d{2}\.json$/), data);
  });

  it('erro do Core vira aviso em português e nada é baixado', async () => {
    const save = vi.spyOn(download, 'saveJsonFile').mockImplementation(() => undefined);
    setup({ 'GET /api/v1/me/export': () => problem(503, 'SERVICE_UNAVAILABLE') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Baixar os meus dados' }));
    expect(await screen.findByText('Este serviço está indisponível agora. Tente mais tarde.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it('mostra um link para abrir cada aplicativo (a exportação de lá é feita lá)', async () => {
    setup();
    open();
    expect(await screen.findByRole('link', { name: 'Abrir Dita' })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: 'Abrir Rasttro' })).toBeInTheDocument();
  });
});

describe('excluir a conta', () => {
  const fill = async (user_: ReturnType<typeof userEvent.setup>, password = 'minha-senha-1') => {
    await user_.click(await screen.findByRole('button', { name: 'Excluir a minha conta' }));
    const dialog = screen.getByRole('dialog');
    await user_.type(within(dialog).getByLabelText('Sua senha'), password);
    await user_.click(within(dialog).getByRole('button', { name: 'Excluir a minha conta' }));
  };

  it('com a senha: esquece a sessão local (sem logout no Core) e mostra "Sua conta foi excluída"', async () => {
    const api = setup({ 'POST /api/v1/me/delete': () => noContent() });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    open(auth);
    await fill(user_);
    expect(await screen.findByText('Sua conta foi excluída')).toBeInTheDocument();
    expect(api.last('POST /api/v1/me/delete')?.body).toEqual({ password: 'minha-senha-1' });
    expect(auth.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(auth.logout).not.toHaveBeenCalled();
    expect(peekFlash()).toEqual({ message: 'conta-excluida' });
  });

  it('sem senha não chama o Core', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Excluir a minha conta' }));
    await user_.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir a minha conta' }));
    expect(await screen.findByText('Informe a sua senha para confirmar.')).toBeInTheDocument();
    expect(api.count('POST /api/v1/me/delete')).toBe(0);
  });

  it('senha errada: "Senha incorreta." e a conta continua', async () => {
    setup({ 'POST /api/v1/me/delete': () => problem(401, 'INVALID_CREDENTIALS') });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    open(auth);
    await fill(user_, 'errada-123');
    expect(await screen.findByText('Senha incorreta.')).toBeInTheDocument();
    expect(auth.clearLocalSession).not.toHaveBeenCalled();
  });

  it('único dono de empresa com mais gente: lista só as empresas que travam', async () => {
    const travada = orgItem({ organization: { id: ORG_ID, name: 'Pastelaria do Zé' }, membership: { role: 'OWNER' } });
    const livre = orgItem({ organization: { id: OTHER_ORG, name: 'Padaria Boa Massa' }, membership: { role: 'OWNER' } });
    const sozinha = orgItem({ organization: { id: THIRD_ORG, name: 'Loja Só Eu' }, membership: { role: 'OWNER' } });
    const mine = membership({ role: 'OWNER' });
    setup(
      {
        'POST /api/v1/me/delete': () => problem(409, 'OWNER_MUST_TRANSFER'),
        [`GET /api/v1/orgs/${ORG_ID}/members`]: () => jsonResponse({ items: [mine, other('MEMBER')] }),
        [`GET /api/v1/orgs/${OTHER_ORG}/members`]: () => jsonResponse({ items: [mine, other('OWNER')] }),
        [`GET /api/v1/orgs/${THIRD_ORG}/members`]: () => jsonResponse({ items: [mine] }),
      },
      [travada, livre, sozinha],
    );
    const user_ = userEvent.setup();
    open();
    await fill(user_);
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText(/passe o cargo de dono para outra pessoa/)).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Pastelaria do Zé' })).toHaveAttribute('href', `/empresas/${ORG_ID}/equipe`);
    expect(within(dialog).queryByRole('link', { name: 'Padaria Boa Massa' })).toBeNull();
    expect(within(dialog).queryByRole('link', { name: 'Loja Só Eu' })).toBeNull();
    expect(ME_ID).toBeTruthy();
  });
});

describe('excluir uma empresa', () => {
  const openDialog = async (user_: ReturnType<typeof userEvent.setup>) => {
    await user_.click(await screen.findByRole('button', { name: 'Excluir a empresa Pastelaria do Zé' }));
    return screen.getByRole('dialog');
  };

  it('só aparecem as empresas em que a pessoa é dona', async () => {
    setup({}, [orgItem(), orgItem({ organization: { id: OTHER_ORG, name: 'Padaria Boa Massa' }, membership: { role: 'ADMIN' } })]);
    open();
    expect(await screen.findByRole('button', { name: 'Excluir a empresa Pastelaria do Zé' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Excluir a empresa Padaria/ })).toBeNull();
  });

  it('quem não é dono de nenhuma empresa não vê o bloco', async () => {
    setup({}, [orgItem({ membership: { role: 'MEMBER' } })]);
    open();
    await screen.findByRole('button', { name: 'Excluir a minha conta' });
    expect(screen.queryByRole('heading', { name: 'Excluir uma empresa' })).toBeNull();
  });

  it('nome diferente: avisa antes de chamar o Core', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    open();
    const dialog = await openDialog(user_);
    await user_.type(within(dialog).getByLabelText(/Digite o nome da empresa/), 'pastelaria do zé');
    await user_.type(within(dialog).getByLabelText('Sua senha'), 'minha-senha-1');
    await user_.click(within(dialog).getByRole('button', { name: 'Excluir a empresa' }));
    expect(await within(dialog).findByText('O nome não confere. Digite exatamente: Pastelaria do Zé')).toBeInTheDocument();
    expect(api.count(`POST /api/v1/orgs/${ORG_ID}/delete`)).toBe(0);
  });

  it('senha e nome certos: exclui, avisa e a empresa sai da lista', async () => {
    let items = [orgItem()];
    const api = mockApi({ 'GET /api/v1/me': () => jsonResponse(user()), 'GET /api/v1/me/orgs': () => jsonResponse({ items }), [`POST /api/v1/orgs/${ORG_ID}/delete`]: () => noContent() });
    const user_ = userEvent.setup();
    open();
    const dialog = await openDialog(user_);
    await user_.type(within(dialog).getByLabelText(/Digite o nome da empresa/), 'Pastelaria do Zé');
    await user_.type(within(dialog).getByLabelText('Sua senha'), 'minha-senha-1');
    items = [];
    await user_.click(within(dialog).getByRole('button', { name: 'Excluir a empresa' }));
    expect(await screen.findByText('A empresa Pastelaria do Zé foi excluída.')).toBeInTheDocument();
    expect(api.last(`POST /api/v1/orgs/${ORG_ID}/delete`)?.body).toEqual({ confirmName: 'Pastelaria do Zé', password: 'minha-senha-1' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: /Excluir a empresa Pastelaria/ })).toBeNull();
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'Senha incorreta.'],
    [403, 'FORBIDDEN', 'Só o dono pode excluir a empresa.'],
    [404, 'NOT_FOUND', 'Empresa não encontrada.'],
    [422, 'VALIDATION_ERROR', 'O nome não confere. Digite exatamente: Pastelaria do Zé'],
  ])('%i %s vira mensagem simples', async (status, code, text) => {
    setup({ [`POST /api/v1/orgs/${ORG_ID}/delete`]: () => problem(status, code) });
    const user_ = userEvent.setup();
    open();
    const dialog = await openDialog(user_);
    await user_.type(within(dialog).getByLabelText(/Digite o nome da empresa/), 'Pastelaria do Zé');
    await user_.type(within(dialog).getByLabelText('Sua senha'), 'minha-senha-1');
    await user_.click(within(dialog).getByRole('button', { name: 'Excluir a empresa' }));
    expect(await within(dialog).findByText(text)).toBeInTheDocument();
  });
});
