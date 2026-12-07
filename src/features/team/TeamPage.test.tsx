import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useToastStore } from '@/stores/toast.store';
import { membership, ME_ID, ORG_ID, orgItem, user, type OrgItemOver } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => useToastStore.setState({ toasts: [] }));

const ORG = `/api/v1/orgs/${ORG_ID}`;
const ZE = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0002';
const MARIA = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0003';

const owner = membership({ role: 'OWNER' });
const ze = membership({ id: 'm-ze', userId: ZE, role: 'MEMBER', appRoles: { dita: 'staff', 'mostra-ai': 'partner' }, user: { id: ZE, name: 'Zé Atendente', email: 'ze@exemplo.com', avatarUrl: null, status: 'ACTIVE', version: 1 } });
const maria = membership({ id: 'm-maria', userId: MARIA, role: 'ADMIN', user: { id: MARIA, name: 'Maria Admin', email: 'maria@exemplo.com', avatarUrl: null, status: 'ACTIVE', version: 1 } });
const pendingInvite = { id: 'inv-1', email: null, phone: '5562988887777', role: 'MEMBER', appRoles: { dita: 'staff' }, status: 'PENDING', expiresAt: '2026-12-14T15:00:00.000Z', createdAt: '2026-12-07T12:00:00.000Z', invitedBy: ME_ID };

function setup(over: OrgItemOver = {}, extra: Parameters<typeof mockApi>[0] = {}, members = [owner, ze, maria]) {
  return mockApi({
    'GET /api/v1/me': () => jsonResponse(user()),
    'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem({ organization: { apps: [{ app: 'dita', status: 'ACTIVE', activatedAt: '2026-12-07T12:00:00.000Z' }, { app: 'mostra-ai', status: 'ACTIVE', activatedAt: '2026-12-07T12:00:00.000Z' }] }, ...over })] }),
    [`GET ${ORG}/members`]: () => jsonResponse({ items: members }),
    [`GET ${ORG}/invitations`]: () => jsonResponse({ items: [pendingInvite] }),
    ...extra,
  });
}

const open = () => renderWithProviders(<App />, { route: `/empresas/${ORG_ID}/equipe` });

describe('equipe', () => {
  it('lista as pessoas com papel e acesso por aplicativo, e os convites esperando', async () => {
    setup();
    open();
    const row = (await screen.findByText('Zé Atendente')).closest('li') as HTMLElement;
    expect(within(row).getByText('Equipe')).toBeInTheDocument();
    expect(within(row).getByText('Dita: atendente')).toBeInTheDocument();
    expect(within(row).getByText('MostraAi: garçom')).toBeInTheDocument();
    expect(screen.getByText('(você)').closest('li')).toHaveTextContent('Ana Souza');
    expect(screen.getByRole('heading', { name: 'Convites esperando resposta' })).toBeInTheDocument();
    expect(screen.getByText('(62) 98888-7777')).toBeInTheDocument();
  });

  it('convite só por WhatsApp: cria e mostra o botão "Enviar pelo WhatsApp" com o link do convite', async () => {
    const api = setup({}, { [`POST ${ORG}/invitations`]: () => jsonResponse({ id: 'inv-2', status: 'PENDING', expiresAt: '2026-12-14T15:00:00.000Z', inviteUrl: 'https://conta.ma-axis.com.br/convite/tok123' }, 201) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.selectOptions(screen.getByLabelText('Como enviar o convite?'), 'whatsapp');
    await user_.type(screen.getByLabelText('WhatsApp da pessoa'), '62999991234');
    await user_.click(screen.getByRole('checkbox', { name: /Dita/ }));
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));

    const send = await screen.findByRole('link', { name: 'Enviar pelo WhatsApp' });
    const href = new URL(send.getAttribute('href') ?? '');
    expect(href.origin + href.pathname).toBe('https://wa.me/5562999991234');
    expect(href.searchParams.get('text')).toContain('https://conta.ma-axis.com.br/convite/tok123');
    expect(href.searchParams.get('text')).toContain('Pastelaria do Zé');
    expect(api.last(`POST ${ORG}/invitations`)?.body).toEqual({ phone: '62999991234', role: 'MEMBER', appRoles: { dita: 'staff' } });
  });

  it('convite por e-mail', async () => {
    const api = setup({}, { [`POST ${ORG}/invitations`]: () => jsonResponse({ id: 'inv-3', status: 'PENDING', expiresAt: '2026-12-14T15:00:00.000Z', inviteUrl: 'https://conta.ma-axis.com.br/convite/tok9' }, 201) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.type(screen.getByLabelText('E-mail da pessoa'), 'joao@exemplo.com');
    await user_.selectOptions(screen.getByLabelText('O que a pessoa pode fazer?'), 'ADMIN');
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText(/Mandamos o convite para joao@exemplo.com/)).toBeInTheDocument();
    expect(api.last(`POST ${ORG}/invitations`)?.body).toEqual({ email: 'joao@exemplo.com', role: 'ADMIN', appRoles: {} });
  });

  it('e-mail ou WhatsApp inválido não chama o Core', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.type(screen.getByLabelText('E-mail da pessoa'), 'sem-arroba');
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('Confira o e-mail.')).toBeInTheDocument();
    expect(api.count(`POST ${ORG}/invitations`)).toBe(0);
  });

  it('limite de pessoas do plano gratuito: cartão do Suporte Axis', async () => {
    setup({}, { [`POST ${ORG}/invitations`]: () => problem(403, 'PLAN_LIMIT') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.type(screen.getByLabelText('E-mail da pessoa'), 'joao@exemplo.com');
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('A equipe chegou ao limite de pessoas do plano gratuito.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quero o Suporte Axis' })).toBeInTheDocument();
  });

  it('pessoa que já faz parte (409): mensagem clara', async () => {
    setup({}, { [`POST ${ORG}/invitations`]: () => problem(409, 'ALREADY_MEMBER') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.type(screen.getByLabelText('E-mail da pessoa'), 'ze@exemplo.com');
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));
    expect(await screen.findByText('Esta pessoa já faz parte da empresa.')).toBeInTheDocument();
  });

  it('muda o acesso: troca os aplicativos de quem é da equipe', async () => {
    const api = setup({}, { [`PATCH ${ORG}/members/${ZE}`]: () => jsonResponse(ze) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Mudar o acesso de Zé Atendente' }));
    const dialog = screen.getByRole('dialog');
    await user_.click(within(dialog).getByRole('checkbox', { name: /MostraAi/ })); // tira o MostraAi
    await user_.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Acesso atualizado.');
    expect(api.last(`PATCH ${ORG}/members/${ZE}`)?.body).toEqual({ role: 'MEMBER', appRoles: { dita: 'staff' } });
  });

  it('tira da equipe só depois de confirmar', async () => {
    const api = setup({}, { [`DELETE ${ORG}/members/${ZE}`]: () => jsonResponse({ ...ze, status: 'REMOVED' }) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Tirar Zé Atendente da equipe' }));
    expect(api.count(`DELETE ${ORG}/members/${ZE}`)).toBe(0);
    await user_.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tirar da equipe' }));
    await screen.findByText('Zé Atendente saiu da equipe.');
    expect(api.count(`DELETE ${ORG}/members/${ZE}`)).toBe(1);
  });

  it('o último dono não pode sair: mensagem do Core em português', async () => {
    setup({}, { [`DELETE ${ORG}/members/${ZE}`]: () => problem(409, 'LAST_OWNER') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Tirar Zé Atendente da equipe' }));
    await user_.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tirar da equipe' }));
    expect(await screen.findByText('A empresa precisa ter pelo menos um dono.')).toBeInTheDocument();
  });

  it('cancela um convite esperando', async () => {
    const api = setup({}, { [`DELETE ${ORG}/invitations/inv-1`]: () => jsonResponse({ ...pendingInvite, status: 'REVOKED' }) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: /Cancelar o convite de/ }));
    await screen.findByText('Convite cancelado.');
    expect(api.count(`DELETE ${ORG}/invitations/inv-1`)).toBe(1);
  });

  it('administrador não mexe em dono; dono mexe em todos', async () => {
    setup({ membership: { role: 'ADMIN' } });
    open();
    await screen.findByText('Zé Atendente');
    expect(screen.queryByRole('button', { name: /Mudar o acesso de Ana Souza/ })).toBeNull(); // dono
    expect(screen.getByRole('button', { name: 'Mudar o acesso de Zé Atendente' })).toBeInTheDocument();
  });

  it('quem é da equipe não vê a tela: só a explicação', async () => {
    setup({ membership: { role: 'MEMBER', appRoles: { dita: 'staff' } } }, { [`GET ${ORG}/members`]: () => problem(403, 'FORBIDDEN') });
    open();
    expect(await screen.findByRole('heading', { name: 'Só o dono e os administradores veem a equipe' })).toBeInTheDocument();
  });

  it('copia o link do convite', async () => {
    setup({}, { [`POST ${ORG}/invitations`]: () => jsonResponse({ id: 'inv-2', status: 'PENDING', expiresAt: '2026-12-14T15:00:00.000Z', inviteUrl: 'https://conta.ma-axis.com.br/convite/tok123' }, 201) });
    const user_ = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText');
    open();
    await user_.click(await screen.findByRole('button', { name: 'Convidar pessoa' }));
    await user_.type(screen.getByLabelText('E-mail da pessoa'), 'joao@exemplo.com');
    await user_.click(screen.getByRole('button', { name: 'Criar convite' }));
    await user_.click(await screen.findByRole('button', { name: 'Copiar o link do convite' }));
    expect(write).toHaveBeenCalledWith('https://conta.ma-axis.com.br/convite/tok123');
  });
});
