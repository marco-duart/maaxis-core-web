import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { clearFlash, peekFlash } from '@/auth/flash';
import { fakeAuth } from '@/test/auth';
import { orgItem, ORG_ID } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';
import { InvitationPreviewPage } from './InvitationPreviewPage';

const TOKEN = 'b'.repeat(43);
const ROUTE = `GET /api/v1/invitations/${TOKEN}`;

afterEach(() => clearFlash());

const open = (auth = fakeAuth()) =>
  renderWithProviders(
    <Routes>
      <Route path="/convite/:token" element={<InvitationPreviewPage />} />
    </Routes>,
    { route: `/convite/${TOKEN}`, auth },
  );

const PREVIEW = { organization: { name: 'Padaria Boa Massa', logoUrl: null }, role: 'MEMBER', invitedBy: 'Maria Silva', emailHint: 'j***@exemplo.com', phoneHint: null, expiresAt: '2026-12-20T15:00:00.000Z' };
const ACCEPT = `POST /api/v1/invitations/${TOKEN}/accept`;

describe('prévia do convite', () => {
  it('mostra quem convidou, a empresa e o papel em linguagem simples', async () => {
    mockApi({ [ROUTE]: () => jsonResponse({ organization: { name: 'Padaria Boa Massa', logoUrl: null }, role: 'ADMIN', invitedBy: 'Maria Silva', emailHint: 'j***@exemplo.com', phoneHint: null, expiresAt: '2026-12-20T15:00:00.000Z' }) });
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Você foi convidado' })).toBeInTheDocument();
    expect(screen.getByText(/convidou você/)).toHaveTextContent('Maria Silva convidou você para a empresa Padaria Boa Massa, como administrador.');
    expect(screen.getByText('Convite enviado para j***@exemplo.com.')).toBeInTheDocument();
    expect(screen.getByText(/Vale até 20\/12\/2026/)).toBeInTheDocument();
  });

  it('convite inexistente, usado ou vencido', async () => {
    mockApi({ [ROUTE]: () => problem(400, 'INVALID_TOKEN') });
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent('Este convite não vale mais. Peça um novo para quem convidou você.');
  });

  it('sem login: "Entrar para aceitar" e "Ainda não tenho conta" voltam para este convite depois', async () => {
    mockApi({ [ROUTE]: () => jsonResponse(PREVIEW) });
    const auth = fakeAuth({ signedIn: false });
    const user_ = userEvent.setup();
    open(auth);
    await user_.click(await screen.findByRole('button', { name: 'Entrar para aceitar' }));
    expect(auth.login).toHaveBeenCalledWith(`/convite/${TOKEN}`);
    await user_.click(screen.getByRole('button', { name: 'Ainda não tenho conta' }));
    expect(auth.signup).toHaveBeenCalledWith(`/convite/${TOKEN}`);
    expect(screen.queryByRole('button', { name: 'Aceitar convite' })).toBeNull();
  });

  it('aceita e mostra só os aplicativos que a pessoa pode abrir', async () => {
    const item = orgItem({
      organization: { name: 'Padaria Boa Massa', apps: [{ app: 'dita', status: 'ACTIVE', activatedAt: '2026-12-07T12:00:00.000Z' }, { app: 'mostra-ai', status: 'ACTIVE', activatedAt: '2026-12-07T12:00:00.000Z' }] },
      membership: { role: 'MEMBER', appRoles: { dita: 'staff' } },
    });
    const api = mockApi({ [ROUTE]: () => jsonResponse(PREVIEW), [ACCEPT]: () => jsonResponse({ orgId: ORG_ID, membershipId: item.membership.id }), 'GET /api/v1/me/orgs': () => jsonResponse({ items: [item] }) });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByRole('heading', { name: 'Pronto!' })).toBeInTheDocument();
    expect(api.count(ACCEPT)).toBe(1);
    expect(await screen.findByText('Padaria Boa Massa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dita' })).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('link', { name: 'MostraAi' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver a minha conta' })).toHaveAttribute('href', '/');
  });

  it('e-mail diferente do convite (403): explica e oferece "Sair e entrar com outra conta" voltando ao convite', async () => {
    mockApi({ [ROUTE]: () => jsonResponse(PREVIEW), [ACCEPT]: () => problem(403, 'FORBIDDEN') });
    const auth = fakeAuth();
    const user_ = userEvent.setup();
    open(auth);
    await user_.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('Este convite foi enviado para outro e-mail. Entre com o e-mail que recebeu o convite.')).toBeInTheDocument();
    await user_.click(screen.getByRole('button', { name: 'Sair e entrar com outra conta' }));
    expect(peekFlash()).toEqual({ returnTo: `/convite/${TOKEN}` });
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });

  it('e-mail não confirmado: manda confirmar o e-mail, sem prometer reenvio', async () => {
    mockApi({ [ROUTE]: () => jsonResponse(PREVIEW), [ACCEPT]: () => problem(403, 'EMAIL_NOT_VERIFIED') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('Confirme o seu e-mail para aceitar. Mandamos o link quando você criou a conta.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('convite vencido na hora de aceitar: mensagem e sem "Tentar de novo"', async () => {
    mockApi({ [ROUTE]: () => jsonResponse(PREVIEW), [ACCEPT]: () => problem(400, 'INVALID_TOKEN') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('Este convite não vale mais. Peça um novo para quem convidou você.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('limite de pessoas do plano gratuito: pede para avisar quem convidou', async () => {
    mockApi({ [ROUTE]: () => jsonResponse(PREVIEW), [ACCEPT]: () => problem(403, 'PLAN_LIMIT') });
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText('A empresa chegou ao limite de pessoas do plano gratuito. Avise quem convidou você.')).toBeInTheDocument();
  });
});
