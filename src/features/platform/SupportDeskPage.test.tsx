import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { useToastStore } from '@/stores/toast.store';
import { ME_ID, ORG_ID, orgItem, user } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => useToastStore.setState({ toasts: [] }));

const NOW = '2026-12-07T12:00:00.000Z';
const OTHER = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f9999';
const found = (over: Record<string, unknown> = {}) => ({ id: OTHER, name: 'Padaria Boa Massa', status: 'ACTIVE', apps: ['dita'], owner: { name: 'Maria Silva', email: 'maria@exemplo.com' }, supportAccessAllowed: true, ...over });
const openSession = { id: 'ss-1', orgId: ORG_ID, staff: { id: ME_ID, name: 'Ana Souza' }, reason: 'Ajustar o cardápio', startedAt: NOW, expiresAt: '2026-12-07T16:00:00.000Z', endedAt: null, endedBy: null, status: 'OPEN' };

function setup(platformRole: 'NONE' | 'MAAXIS_SUPPORT' | 'MAAXIS_ADMIN', extra: Parameters<typeof mockApi>[0] = {}, items = [orgItem({ membership: { role: 'MEMBER' } })]) {
  return mockApi({ 'GET /api/v1/me': () => jsonResponse(user({ platformRole })), 'GET /api/v1/me/orgs': () => jsonResponse({ items }), ...extra });
}
const open = () => renderWithProviders(<App />, { route: '/equipe-maaxis' });

describe('equipe Maaxis', () => {
  it('quem não é da equipe vê a página 404 e o menu não tem o item', async () => {
    setup('NONE');
    open();
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Equipe Maaxis' })).toBeNull();
  });

  it('quem é da equipe vê o item no menu e a tela', async () => {
    setup('MAAXIS_SUPPORT');
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Equipe Maaxis' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Equipe Maaxis' })).toHaveAttribute('href', '/equipe-maaxis');
    expect(await screen.findByText('Você não tem nenhuma sessão aberta.')).toBeInTheDocument();
  });

  it('busca com menos de 2 letras é recusada na tela', async () => {
    const api = setup('MAAXIS_ADMIN');
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText('Nome, CPF/CNPJ ou e-mail do dono'), 'a');
    await user_.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Digite pelo menos 2 letras.')).toBeInTheDocument();
    expect(api.calls.some((c) => c.route === 'GET /api/v1/support/orgs')).toBe(false);
  });

  it('busca, mostra o dono e abre a sessão com motivo e horas', async () => {
    const api = setup('MAAXIS_ADMIN', { 'GET /api/v1/support/orgs': () => jsonResponse({ items: [found()] }), 'POST /api/v1/support/sessions': () => jsonResponse({ ...openSession, orgId: OTHER }, 201) });
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText('Nome, CPF/CNPJ ou e-mail do dono'), 'padaria');
    await user_.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Dono: Maria Silva (maria@exemplo.com)')).toBeInTheDocument();
    await user_.click(screen.getByRole('button', { name: 'Abrir sessão em Padaria Boa Massa' }));
    const dialog = screen.getByRole('dialog');
    await user_.click(within(dialog).getByRole('button', { name: 'Abrir sessão' }));
    expect(await within(dialog).findByText('Explique o motivo (pelo menos 5 letras).')).toBeInTheDocument();
    expect(api.count('POST /api/v1/support/sessions')).toBe(0);
    await user_.type(within(dialog).getByLabelText(/Motivo/), 'Cliente pediu ajuda com o catálogo');
    await user_.selectOptions(within(dialog).getByLabelText('Por quanto tempo?'), '2');
    await user_.click(within(dialog).getByRole('button', { name: 'Abrir sessão' }));
    expect(await screen.findByText('Sessão aberta em Padaria Boa Massa.')).toBeInTheDocument();
    expect(api.last('POST /api/v1/support/sessions')?.body).toEqual({ orgId: OTHER, reason: 'Cliente pediu ajuda com o catálogo', hours: 2 });
  });

  it('dono que não liberou o acesso: botão desabilitado com a explicação', async () => {
    setup('MAAXIS_ADMIN', { 'GET /api/v1/support/orgs': () => jsonResponse({ items: [found({ supportAccessAllowed: false })] }) });
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText('Nome, CPF/CNPJ ou e-mail do dono'), 'padaria');
    await user_.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('O dono não liberou o acesso')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir sessão em Padaria Boa Massa' })).toBeDisabled();
  });

  it('nenhuma empresa encontrada', async () => {
    setup('MAAXIS_ADMIN', { 'GET /api/v1/support/orgs': () => jsonResponse({ items: [] }) });
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText('Nome, CPF/CNPJ ou e-mail do dono'), 'xyz');
    await user_.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Nenhuma empresa encontrada.')).toBeInTheDocument();
  });

  it.each([
    [403, 'PLAN_LIMIT', 'O plano desta empresa não inclui acesso do suporte.'],
    [409, 'ALREADY_MEMBER', 'Você já tem uma sessão aberta nesta empresa. Encerre antes de abrir outra.'],
    [423, 'ORG_SUSPENDED', 'Esta empresa está suspensa.'],
  ])('%i %s vira mensagem simples', async (status, code, text) => {
    setup('MAAXIS_SUPPORT', { 'GET /api/v1/support/orgs': () => jsonResponse({ items: [found()] }), 'POST /api/v1/support/sessions': () => problem(status, code) });
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText('Nome, CPF/CNPJ ou e-mail do dono'), 'padaria');
    await user_.click(screen.getByRole('button', { name: 'Buscar' }));
    await user_.click(await screen.findByRole('button', { name: 'Abrir sessão em Padaria Boa Massa' }));
    const dialog = screen.getByRole('dialog');
    await user_.type(within(dialog).getByLabelText(/Motivo/), 'Cliente pediu ajuda');
    await user_.click(within(dialog).getByRole('button', { name: 'Abrir sessão' }));
    expect(await within(dialog).findByText(text)).toBeInTheDocument();
  });

  it('lista as sessões abertas, com os apps da empresa, e encerra', async () => {
    const supportItem = orgItem({ organization: { name: 'Pastelaria do Zé' }, membership: { role: 'SUPPORT' } });
    const api = setup(
      'MAAXIS_ADMIN',
      { [`GET /api/v1/orgs/${ORG_ID}/support-sessions`]: () => jsonResponse({ items: [openSession] }), 'POST /api/v1/support/sessions/ss-1/end': () => jsonResponse({ ...openSession, status: 'ENDED', endedAt: NOW }) },
      [supportItem],
    );
    const user_ = userEvent.setup();
    open();
    expect(await screen.findByRole('heading', { name: 'Pastelaria do Zé' })).toBeInTheDocument();
    expect(await screen.findByText(/Motivo: Ajustar o cardápio/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir Dita' })).toHaveAttribute('target', '_blank');
    await user_.click(screen.getByRole('button', { name: 'Encerrar a sessão em Pastelaria do Zé' }));
    expect(await screen.findByText('Sessão encerrada em Pastelaria do Zé.')).toBeInTheDocument();
    expect(api.count('POST /api/v1/support/sessions/ss-1/end')).toBe(1);
  });
});
