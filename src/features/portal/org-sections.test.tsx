import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { useToastStore } from '@/stores/toast.store';
import { entitlement, freeFeatures, ORG_ID, orgItem, user, type OrgItemOver } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => useToastStore.setState({ toasts: [] }));

const ORG = `/api/v1/orgs/${ORG_ID}`;
const NOW = '2026-12-07T12:00:00.000Z';

function setup(over: OrgItemOver = {}, extra: Parameters<typeof mockApi>[0] = {}) {
  let item = orgItem(over);
  const api = mockApi({
    'GET /api/v1/me': () => jsonResponse(user()),
    'GET /api/v1/me/orgs': () => jsonResponse({ items: [item] }),
    ...extra,
  });
  return { api, setItem: (next: OrgItemOver) => (item = orgItem(next)) };
}
const open = (path: string) => renderWithProviders(<App />, { route: `/empresas/${ORG_ID}/${path}` });

describe('aplicativos', () => {
  it('mostra o estado de cada app e ativa um app desligado', async () => {
    const { api, setItem } = setup({}, { [`POST ${ORG}/apps/mostra-ai/activate`]: () => jsonResponse({}) });
    const user_ = userEvent.setup();
    open('aplicativos');
    const dita = (await screen.findByRole('heading', { name: 'Dita' })).closest('li') as HTMLElement;
    expect(within(dita).getByText('Ligado')).toBeInTheDocument();
    const mostra = screen.getByRole('heading', { name: 'MostraAi' }).closest('li') as HTMLElement;
    expect(within(mostra).getByText('Desligado')).toBeInTheDocument();
    setItem({ organization: { apps: [{ app: 'dita', status: 'ACTIVE', activatedAt: NOW }, { app: 'mostra-ai', status: 'ACTIVE', activatedAt: NOW }] } });
    await user_.click(within(mostra).getByRole('button', { name: 'Ativar MostraAi grátis' }));
    expect(await screen.findByText('MostraAi ligado para a sua empresa.')).toBeInTheDocument();
    expect(api.count(`POST ${ORG}/apps/mostra-ai/activate`)).toBe(1);
    expect(await within(screen.getByRole('heading', { name: 'MostraAi' }).closest('li') as HTMLElement).findByText('Ligado')).toBeInTheDocument();
  });

  it('desligar pede confirmação e explica que os dados ficam guardados', async () => {
    const { api } = setup({}, { [`POST ${ORG}/apps/dita/deactivate`]: () => jsonResponse({}) });
    const user_ = userEvent.setup();
    open('aplicativos');
    await user_.click(await screen.findByRole('button', { name: 'Desligar Dita' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Os dados ficam guardados. Você pode ativar de novo quando quiser.')).toBeInTheDocument();
    expect(api.count(`POST ${ORG}/apps/dita/deactivate`)).toBe(0);
    await user_.click(within(dialog).getByRole('button', { name: 'Desligar' }));
    expect(await screen.findByText('Dita desligado.')).toBeInTheDocument();
    expect(api.count(`POST ${ORG}/apps/dita/deactivate`)).toBe(1);
  });

  it('quem é da equipe vê os apps e o link para abrir, mas não liga nem desliga', async () => {
    setup({ membership: { role: 'MEMBER', appRoles: { dita: 'staff' } } });
    open('aplicativos');
    await screen.findByRole('heading', { name: 'Dita' });
    expect(screen.queryByRole('button', { name: /Desligar|Ativar/ })).toBeNull();
    expect(screen.getByRole('link', { name: /Abrir no navegador/ })).toHaveAttribute('target', '_blank');
    expect(screen.getByText('Só o dono e os administradores ligam ou desligam aplicativos.')).toBeInTheDocument();
  });

  it('erro do Core ao ligar vira mensagem na tela', async () => {
    setup({}, { [`POST ${ORG}/apps/profyla/activate`]: () => problem(403, 'PLAN_LIMIT') });
    const user_ = userEvent.setup();
    open('aplicativos');
    await user_.click(await screen.findByRole('button', { name: 'Ativar Profyla grátis' }));
    expect(await screen.findByText('Isto passa do limite do seu plano.')).toBeInTheDocument();
  });
});

describe('plano', () => {
  it('plano gratuito: valores em palavras, "Sem limite" e o cartão do Suporte Axis com WhatsApp', async () => {
    setup({ entitlement: { features: { ...freeFeatures, 'org.max_members': -1 } } });
    open('plano');
    expect(await screen.findByRole('heading', { name: 'Plano Gratuito' })).toBeInTheDocument();
    expect(screen.getByText('O plano gratuito não tem prazo para acabar.')).toBeInTheDocument();
    const members = screen.getByText('Pessoas na equipe').closest('li') as HTMLElement;
    expect(within(members).getByText('Sem limite')).toBeInTheDocument();
    const stock = screen.getByText('Controle de estoque').closest('li') as HTMLElement;
    expect(within(stock).getByText('Não incluído')).toBeInTheDocument();
    expect(screen.getByText('Com a sua própria chave')).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: 'Quero o Suporte Axis' });
    const url = new URL(cta.getAttribute('href') ?? '');
    expect(url.hostname).toBe('wa.me');
    expect(url.searchParams.get('text')).toContain('Pastelaria do Zé');
  });

  it('Suporte Axis: mostra a validade e esconde o convite para contratar', async () => {
    setup({ entitlement: { planKey: 'suporte-axis', effectivePlan: 'suporte-axis', validUntil: '2027-06-30T12:00:00.000Z', features: { ...freeFeatures, 'catalog.stock': true } } });
    open('plano');
    expect(await screen.findByRole('heading', { name: 'Plano Suporte Axis' })).toBeInTheDocument();
    expect(screen.getByText('Vale até 30/06/2027.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Quero o Suporte Axis' })).toBeNull();
  });

  it('assinatura vencida cai no plano gratuito (effectivePlan)', async () => {
    setup({ entitlement: entitlement({ planKey: 'suporte-axis', effectivePlan: 'gratuito', validUntil: '2026-11-01T12:00:00.000Z' }) });
    open('plano');
    expect(await screen.findByRole('heading', { name: 'Plano Gratuito' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quero o Suporte Axis' })).toBeInTheDocument();
  });
});

describe('suporte', () => {
  const closed = { id: 'ss-1', orgId: ORG_ID, staff: { id: 'st-1', name: 'Carla da Axis' }, reason: 'Ajustar o cardápio', startedAt: '2026-12-01T13:00:00.000Z', expiresAt: '2026-12-01T17:00:00.000Z', endedAt: '2026-12-01T14:30:00.000Z', endedBy: 'st-1', status: 'ENDED' };

  it('mostra o histórico de quando a equipe entrou, com motivo e duração', async () => {
    setup({}, { [`GET ${ORG}/support-sessions`]: () => jsonResponse({ items: [closed, { ...closed, id: 'ss-2', reason: 'Dúvida sobre o plano', status: 'OPEN', endedAt: null, endedBy: null }] }) });
    open('suporte');
    expect(await screen.findByText('Motivo: Ajustar o cardápio')).toBeInTheDocument();
    expect(screen.getByText('Durou 1 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('Aberta agora')).toBeInTheDocument();
  });

  it('sem histórico: diz que a equipe nunca entrou', async () => {
    setup({}, { [`GET ${ORG}/support-sessions`]: () => jsonResponse({ items: [] }) });
    open('suporte');
    expect(await screen.findByText('A equipe M.A. Axis ainda não entrou na sua conta.')).toBeInTheDocument();
  });

  it('liga a permissão e desliga de novo, mandando {allowed}', async () => {
    const { api, setItem } = setup({}, { [`GET ${ORG}/support-sessions`]: () => jsonResponse({ items: [] }), [`PATCH ${ORG}/support-access`]: () => jsonResponse({}) });
    const user_ = userEvent.setup();
    open('suporte');
    const sw = await screen.findByRole('switch', { name: /Permitir que a equipe M.A. Axis entre/ });
    expect(sw).not.toBeChecked();
    setItem({ organization: { supportAccessAllowed: true } });
    await user_.click(sw);
    expect(await screen.findByText('A equipe M.A. Axis pode entrar na sua conta quando você pedir ajuda.')).toBeInTheDocument();
    expect(api.last(`PATCH ${ORG}/support-access`)?.body).toEqual({ allowed: true });
    await screen.findByRole('switch', { checked: true });
    setItem({ organization: { supportAccessAllowed: false } });
    await user_.click(screen.getByRole('switch'));
    expect(await screen.findByText('A equipe M.A. Axis não pode mais entrar na sua conta.')).toBeInTheDocument();
    expect(api.last(`PATCH ${ORG}/support-access`)?.body).toEqual({ allowed: false });
  });

  it('quem é da equipe não vê a tela de suporte e o histórico nem é pedido', async () => {
    const { api } = setup({ membership: { role: 'MEMBER', appRoles: { dita: 'staff' } } });
    open('suporte');
    expect(await screen.findByRole('heading', { name: 'Só o dono e os administradores veem o suporte' })).toBeInTheDocument();
    expect(api.count(`GET ${ORG}/support-sessions`)).toBe(0);
  });
});
