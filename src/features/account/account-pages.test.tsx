import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { jsonResponse, mockApi, noContent, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { VerifyEmailPage } from './VerifyEmailPage';

const FORGOT = 'POST /api/v1/account/forgot-password';
const RESET = 'POST /api/v1/account/reset-password';
const VERIFY = 'POST /api/v1/account/verify-email';
const TOKEN = 'a'.repeat(43);

function openAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
      <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
      <Route path="/verificar-email" element={<VerifyEmailPage />} />
    </Routes>,
    { route },
  );
}

describe('esqueci minha senha', () => {
  it('pede o e-mail e mostra sempre a mesma resposta, sem revelar se a conta existe', async () => {
    const api = mockApi({ [FORGOT]: () => jsonResponse({}, 202) });
    const user = userEvent.setup();
    openAt('/esqueci-senha');
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Se existir uma conta com esse e-mail, mandamos um link');
    expect(api.calls[0]?.body).toEqual({ email: 'ana@exemplo.com' });
  });

  it('e-mail inválido não chama o servidor', async () => {
    const api = mockApi({});
    const user = userEvent.setup();
    openAt('/esqueci-senha');
    await user.type(screen.getByLabelText('E-mail'), 'sem-arroba');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));
    expect(await screen.findByText('Confira o e-mail.')).toBeInTheDocument();
    expect(api.calls).toHaveLength(0);
  });

  it('muitos pedidos: avisa quanto esperar', async () => {
    mockApi({ [FORGOT]: () => problem(429, 'RATE_LIMITED', { retryAfterSeconds: 3600 }) });
    const user = userEvent.setup();
    openAt('/esqueci-senha');
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Espere 60 minutos');
  });
});

describe('redefinir senha', () => {
  it('troca a senha com o link do e-mail', async () => {
    const api = mockApi({ [RESET]: () => noContent() });
    const user = userEvent.setup();
    openAt(`/redefinir-senha?token=${TOKEN}`);
    await user.type(screen.getByLabelText('Senha nova'), 'uma senha nova 2026');
    await user.type(screen.getByLabelText('Repita a senha nova'), 'uma senha nova 2026');
    await user.click(screen.getByRole('button', { name: 'Salvar senha nova' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Senha alterada' })).toBeInTheDocument();
    expect(api.calls[0]?.body).toEqual({ token: TOKEN, password: 'uma senha nova 2026' });
  });

  it('senhas diferentes: não envia', async () => {
    const api = mockApi({});
    const user = userEvent.setup();
    openAt(`/redefinir-senha?token=${TOKEN}`);
    await user.type(screen.getByLabelText('Senha nova'), 'uma senha nova 2026');
    await user.type(screen.getByLabelText('Repita a senha nova'), 'outra coisa 2026');
    await user.click(screen.getByRole('button', { name: 'Salvar senha nova' }));
    expect(await screen.findByText('As senhas não são iguais.')).toBeInTheDocument();
    expect(api.calls).toHaveLength(0);
  });

  it('senha curta: pede 8 caracteres', async () => {
    mockApi({});
    const user = userEvent.setup();
    openAt(`/redefinir-senha?token=${TOKEN}`);
    await user.type(screen.getByLabelText('Senha nova'), 'curta');
    await user.type(screen.getByLabelText('Repita a senha nova'), 'curta');
    await user.click(screen.getByRole('button', { name: 'Salvar senha nova' }));
    expect(await screen.findByText('Use pelo menos 8 caracteres.', { selector: '[role=alert]' })).toBeInTheDocument();
  });

  it('link vencido ou já usado: avisa e leva a pedir outro', async () => {
    mockApi({ [RESET]: () => problem(400, 'INVALID_TOKEN') });
    const user = userEvent.setup();
    openAt(`/redefinir-senha?token=${TOKEN}`);
    await user.type(screen.getByLabelText('Senha nova'), 'uma senha nova 2026');
    await user.type(screen.getByLabelText('Repita a senha nova'), 'uma senha nova 2026');
    await user.click(screen.getByRole('button', { name: 'Salvar senha nova' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este link expirou ou já foi usado.');
    expect(screen.getByRole('link', { name: 'Pedir um link novo' })).toHaveAttribute('href', '/esqueci-senha');
  });

  it('sem o código no endereço: mesma tela de link vencido', () => {
    mockApi({});
    openAt('/redefinir-senha');
    expect(screen.getByRole('alert')).toHaveTextContent('Este link expirou ou já foi usado.');
  });
});

describe('verificar e-mail', () => {
  it('confirma ao abrir, uma única vez', async () => {
    const api = mockApi({ [VERIFY]: () => noContent() });
    openAt(`/verificar-email?token=${TOKEN}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'E-mail confirmado' })).toBeInTheDocument();
    expect(api.count(VERIFY)).toBe(1);
    expect(api.calls[0]?.body).toEqual({ token: TOKEN });
  });

  it('link inválido: avisa, sem prometer reenvio', async () => {
    mockApi({ [VERIFY]: () => problem(400, 'INVALID_TOKEN') });
    openAt(`/verificar-email?token=${TOKEN}`);
    expect(await screen.findByRole('alert')).toHaveTextContent('Este link expirou ou já foi usado.');
    expect(screen.getByText(/já tinha confirmado/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('sem o código no endereço não chama o servidor', () => {
    const api = mockApi({});
    openAt('/verificar-email');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(api.calls).toHaveLength(0);
  });
});
