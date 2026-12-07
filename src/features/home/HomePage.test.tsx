import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '@/App';
import { ORG_ID, orgItem, user } from '@/test/fixtures';
import { jsonResponse, mockApi } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

const card = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('li') as HTMLElement;

function home(items: ReturnType<typeof orgItem>[], me = user()) {
  return mockApi({ 'GET /api/v1/me': () => jsonResponse(me), 'GET /api/v1/me/orgs': () => jsonResponse({ items }) });
}

describe('Início', () => {
  it('sem empresa: chama a cadastrar o negócio e deixa claro que nem todo mundo precisa', async () => {
    home([]);
    renderWithProviders(<App />, { route: '/' });
    expect(await screen.findByRole('heading', { level: 3, name: 'Cadastre o seu negócio' })).toBeInTheDocument();
    expect(screen.getByText(/Você só precisa disso se tem um negócio/)).toBeInTheDocument();
    // os apps que dependem de empresa levam a cadastrar; o Rasttro abre direto
    expect(within(card('Dita')).getByRole('link', { name: /Ativar grátis/ })).toHaveAttribute('href', '/empresas/nova');
    expect(within(card('Rasttro')).getByRole('link', { name: /Abrir no navegador/ })).toHaveAttribute('href', 'https://www.rasttro.app.br');
    expect(within(card('Rasttro')).getByRole('link', { name: /Baixar no Google Play/ })).toHaveAttribute('href', expect.stringContaining('play.google.com'));
  });

  it('com empresa: lista com o papel e o plano; app ligado abre, app desligado oferece ativar', async () => {
    home([orgItem()]);
    renderWithProviders(<App />, { route: '/' });
    const orgLink = await screen.findByRole('link', { name: /Pastelaria do Zé/ });
    expect(orgLink).toHaveAttribute('href', `/empresas/${ORG_ID}`);
    expect(within(orgLink).getByText('Dono')).toBeInTheDocument();
    expect(within(orgLink).getByText('Gratuito')).toBeInTheDocument();
    expect(within(card('Dita')).getByRole('link', { name: /Abrir no navegador/ })).toHaveAttribute('href', 'https://www.dita.app.br');
    expect(within(card('MostraAi')).getByRole('link', { name: /Ativar grátis/ })).toHaveAttribute('href', `/empresas/${ORG_ID}/aplicativos`);
  });

  it('plano Suporte Axis aparece como selo', async () => {
    home([orgItem({ entitlement: { planKey: 'suporte-axis', effectivePlan: 'suporte-axis' } })]);
    renderWithProviders(<App />, { route: '/' });
    expect(await screen.findByText('Suporte Axis')).toBeInTheDocument();
  });

  it('quem é só da equipe não ativa app: pede ao dono', async () => {
    home([orgItem({ membership: { role: 'MEMBER', appRoles: { dita: 'staff' } } })]);
    renderWithProviders(<App />, { route: '/' });
    await screen.findByRole('link', { name: /Pastelaria do Zé/ });
    expect(within(card('MostraAi')).getByText(/Peça ao dono ou a um administrador/)).toBeInTheDocument();
    expect(within(card('MostraAi')).queryByRole('link')).toBeNull();
  });

  it('e-mail não confirmado: faixa que orienta a procurar o e-mail, sem prometer reenvio', async () => {
    home([], user({ emailVerified: false }));
    renderWithProviders(<App />, { route: '/' });
    const banner = await screen.findByText('Confirme o seu e-mail');
    expect(banner.closest('[role=status]')).toHaveTextContent('Procure o e-mail da Conta Maaxis na sua caixa de entrada');
    expect(screen.queryByRole('button', { name: /Reenviar/ })).toBeNull();
  });

  it('empresa criada pelo painel: o dono vê o cartão dos Termos e aceita', async () => {
    let accepted = false;
    const api = mockApi({
      'GET /api/v1/me': () => jsonResponse(user()),
      'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem({ orgTermsAccepted: accepted })] }),
      'GET /api/v1/legal/active': () => jsonResponse({ items: [{ id: '00000000-0000-4000-8000-000000000003', kind: 'ORG_TERMS', version: '1', title: 'Termos da empresa', url: 'https://ma-axis.com.br/termos-empresa' }] }),
      [`POST /api/v1/orgs/${ORG_ID}/terms`]: () => {
        accepted = true;
        return jsonResponse({ accepted: 'true' });
      },
    });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/' });
    expect(await screen.findByRole('heading', { name: 'Aceite os Termos de Uso da empresa' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'os Termos de Uso da empresa' })).toHaveAttribute('href', 'https://ma-axis.com.br/termos-empresa');
    await user_.click(screen.getByRole('button', { name: 'Aceitar os Termos' }));
    await screen.findByText('Termos aceitos. Obrigado!');
    expect(api.count(`POST /api/v1/orgs/${ORG_ID}/terms`)).toBe(1);
    expect(screen.queryByRole('heading', { name: 'Aceite os Termos de Uso da empresa' })).toBeNull();
  });

  it('quem não é dono não vê o cartão dos Termos', async () => {
    home([orgItem({ membership: { role: 'ADMIN' }, orgTermsAccepted: false })]);
    renderWithProviders(<App />, { route: '/' });
    await screen.findByRole('link', { name: /Pastelaria do Zé/ });
    expect(screen.queryByRole('heading', { name: 'Aceite os Termos de Uso da empresa' })).toBeNull();
  });
});
