import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';
import { InvitationPreviewPage } from './InvitationPreviewPage';

const TOKEN = 'b'.repeat(43);
const ROUTE = `GET /api/v1/invitations/${TOKEN}`;

const open = () =>
  renderWithProviders(
    <Routes>
      <Route path="/convite/:token" element={<InvitationPreviewPage />} />
    </Routes>,
    { route: `/convite/${TOKEN}` },
  );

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
});
