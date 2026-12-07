import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { navigation } from '@/lib/navigation';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';
import { InteractionPage } from './InteractionPage';

const DETAILS = '/interaction/u1/api/details';
const LOGIN = '/interaction/u1/api/login';
const SIGNUP = '/interaction/u1/api/signup';
const ABORT = '/interaction/u1/api/abort';
const LEGAL = '/api/v1/legal/active';

const details = (over: Record<string, unknown> = {}) =>
  jsonResponse({ client: { id: 'rasttro-web', displayName: 'Rasttro', logoUrl: null, brandColor: '#E4572E' }, prompt: 'login', screenHint: 'login', loginHint: null, uiLocales: null, ...over });
const legal = () =>
  jsonResponse({
    items: [
      { id: '00000000-0000-4000-8000-000000000001', kind: 'ACCOUNT_TERMS', version: '1', title: 'Termos de Uso', url: 'https://ma-axis.com.br/termos' },
      { id: '00000000-0000-4000-8000-000000000002', kind: 'PRIVACY', version: '1', title: 'Privacidade', url: 'https://ma-axis.com.br/privacidade' },
    ],
  });

function open() {
  return renderWithProviders(
    <Routes>
      <Route path="/interaction/:uid" element={<InteractionPage />} />
    </Routes>,
    { route: '/interaction/u1' },
  );
}

async function fillLogin(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  const emailField = screen.getByLabelText('E-mail');
  await user.clear(emailField);
  await user.type(emailField, email);
  await user.type(screen.getByLabelText('Senha'), password);
}

describe('tela de entrada (interação)', () => {
  it('abre na aba Entrar, com o nome do app e a cor dele', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details() });
    const { container } = open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar no Rasttro com sua conta Maaxis' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Entrar' })).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelector('[style*="--colors-brand"]')).not.toBeNull();
    expect(screen.getByText('R')).toBeInTheDocument(); // sem logo: a inicial do app
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute('target', '_blank');
  });

  it('screenHint=signup abre direto na aba Criar conta', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details({ screenHint: 'signup' }), [`GET ${LEGAL}`]: legal });
    open();
    expect(await screen.findByRole('tab', { name: 'Criar conta', selected: true })).toBeInTheDocument();
    expect(await screen.findByLabelText('Seu nome')).toBeInTheDocument();
  });

  it('loginHint preenche o e-mail e leva o foco para a senha', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details({ loginHint: 'ana@exemplo.com' }) });
    open();
    const email = await screen.findByLabelText('E-mail');
    expect(email).toHaveValue('ana@exemplo.com');
    await waitFor(() => expect(screen.getByLabelText('Senha')).toHaveFocus());
  });

  it('login certo manda e-mail e senha e segue para o endereço devolvido', async () => {
    const assign = vi.spyOn(navigation, 'assign').mockImplementation(() => undefined);
    const api = mockApi({ [`GET ${DETAILS}`]: () => details(), [`POST ${LOGIN}`]: () => jsonResponse({ redirectTo: 'http://localhost:5176/auth/callback?code=x' }) });
    const user = userEvent.setup();
    open();
    await screen.findByLabelText('E-mail');
    await fillLogin(user, '  Ana@Exemplo.com ', 'segredo-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('http://localhost:5176/auth/callback?code=x'));
    expect(api.calls.find((c) => c.route === `POST ${LOGIN}`)?.body).toEqual({ email: 'Ana@Exemplo.com', password: 'segredo-123' });
  });

  it('campos vazios mostram o que falta e não chamam o servidor', async () => {
    const api = mockApi({ [`GET ${DETAILS}`]: () => details() });
    const user = userEvent.setup();
    open();
    await screen.findByLabelText('E-mail');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Informe o e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument();
    expect(api.count(`POST ${LOGIN}`)).toBe(0);
  });

  it('senha errada: "E-mail ou senha não conferem."', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details(), [`POST ${LOGIN}`]: () => problem(401, 'INVALID_CREDENTIALS') });
    const user = userEvent.setup();
    open();
    await screen.findByLabelText('E-mail');
    await fillLogin(user, 'ana@exemplo.com', 'errada-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha não conferem.');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('muitas tentativas: orienta esperar 15 minutos ou redefinir a senha', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details(), [`POST ${LOGIN}`]: () => problem(429, 'RATE_LIMITED', { retryAfterSeconds: 900 }) });
    const user = userEvent.setup();
    open();
    await screen.findByLabelText('E-mail');
    await fillLogin(user, 'ana@exemplo.com', 'errada-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Espere 15 minutos ou redefina a senha.');
  });

  it('o botão "mostrar" troca o tipo do campo de senha', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details() });
    const user = userEvent.setup();
    open();
    const password = await screen.findByLabelText('Senha');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Mostrar a senha' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Esconder a senha' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('as setas do teclado trocam de aba', async () => {
    mockApi({ [`GET ${DETAILS}`]: () => details(), [`GET ${LEGAL}`]: legal });
    const user = userEvent.setup();
    open();
    const entrar = await screen.findByRole('tab', { name: 'Entrar' });
    entrar.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Criar conta' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Criar conta' })).toHaveFocus();
    expect(await screen.findByLabelText('Seu nome')).toBeInTheDocument();
  });

  describe('criar conta', () => {
    const base = { [`GET ${DETAILS}`]: () => details({ screenHint: 'signup' }), [`GET ${LEGAL}`]: legal };

    async function fillSignup(user: ReturnType<typeof userEvent.setup>) {
      await user.type(await screen.findByLabelText('Seu nome'), 'Ana Souza');
      await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
      await user.type(screen.getByLabelText('Senha'), 'uma senha boa 2026');
    }

    it('mostra os links dos Termos e da Privacidade que o Core indicou', async () => {
      mockApi(base);
      open();
      const terms = await screen.findByRole('link', { name: 'Termos de Uso' });
      expect(terms).toHaveAttribute('href', 'https://ma-axis.com.br/termos');
      expect(terms).toHaveAttribute('target', '_blank');
      expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', 'https://ma-axis.com.br/privacidade');
    });

    it('exige aceitar os termos e senha de 8+ caracteres', async () => {
      const api = mockApi(base);
      const user = userEvent.setup();
      open();
      await user.type(await screen.findByLabelText('Seu nome'), 'Ana Souza');
      await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
      await user.type(screen.getByLabelText('Senha'), 'curta');
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      expect(await screen.findByText('Use pelo menos 8 caracteres.', { selector: '[role=alert]' })).toBeInTheDocument();
      expect(screen.getByText('Marque para continuar.')).toBeInTheDocument();
      expect(api.count(`POST ${SIGNUP}`)).toBe(0);
    });

    it('aplica a máscara no WhatsApp e manda só os dígitos', async () => {
      const assign = vi.spyOn(navigation, 'assign').mockImplementation(() => undefined);
      const api = mockApi({ ...base, [`POST ${SIGNUP}`]: () => jsonResponse({ redirectTo: 'http://localhost:5176/auth/callback?code=y' }) });
      const user = userEvent.setup();
      open();
      await fillSignup(user);
      const phone = screen.getByLabelText(/WhatsApp/);
      await user.type(phone, '62999991234');
      expect(phone).toHaveValue('(62) 99999-1234');
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      await waitFor(() => expect(assign).toHaveBeenCalledWith('http://localhost:5176/auth/callback?code=y'));
      expect(api.calls.find((c) => c.route === `POST ${SIGNUP}`)?.body).toEqual({ name: 'Ana Souza', email: 'ana@exemplo.com', password: 'uma senha boa 2026', phone: '62999991234', acceptTerms: true });
    });

    it('WhatsApp vazio vai como nulo', async () => {
      vi.spyOn(navigation, 'assign').mockImplementation(() => undefined);
      const api = mockApi({ ...base, [`POST ${SIGNUP}`]: () => jsonResponse({ redirectTo: 'http://x.test/' }) });
      const user = userEvent.setup();
      open();
      await fillSignup(user);
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      await waitFor(() => expect(api.count(`POST ${SIGNUP}`)).toBe(1));
      expect(api.calls.find((c) => c.route === `POST ${SIGNUP}`)?.body).toMatchObject({ phone: null });
    });

    it('e-mail que já existe: troca para a aba Entrar com o e-mail preenchido e avisa', async () => {
      mockApi({ ...base, [`POST ${SIGNUP}`]: () => problem(409, 'EMAIL_TAKEN') });
      const user = userEvent.setup();
      open();
      await fillSignup(user);
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      expect(await screen.findByRole('tab', { name: 'Entrar', selected: true })).toBeInTheDocument();
      expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com');
      expect(screen.getByRole('status')).toHaveTextContent('Já existe uma conta com esse e-mail. Quer entrar?');
    });

    it('erro de validação do Core aparece embaixo do campo certo', async () => {
      mockApi({ ...base, [`POST ${SIGNUP}`]: () => problem(400, 'VALIDATION_ERROR', { errors: [{ path: 'password', message: 'Essa senha é muito comum.' }] }) });
      const user = userEvent.setup();
      open();
      await fillSignup(user);
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      const alert = await screen.findByText('Essa senha é muito comum.');
      expect(alert).toHaveAttribute('role', 'alert');
      expect(screen.getByLabelText('Senha')).toHaveAttribute('aria-invalid', 'true');
    });

    it('cadastro desligado no Core: mensagem de indisponível', async () => {
      mockApi({ ...base, [`POST ${SIGNUP}`]: () => problem(503, 'SERVICE_UNAVAILABLE') });
      const user = userEvent.setup();
      open();
      await fillSignup(user);
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('O cadastro está indisponível agora. Tente mais tarde.');
    });
  });

  describe('link expirado', () => {
    it('ao abrir: mensagem para voltar ao app, sem botão de saída', async () => {
      mockApi({ [`GET ${DETAILS}`]: () => problem(410, 'INTERACTION_EXPIRED') });
      open();
      expect(await screen.findByRole('heading', { level: 1, name: 'Link de entrada expirado' })).toBeInTheDocument();
      expect(screen.getByText('Este link de entrada expirou. Volte ao aplicativo e toque em Entrar de novo.')).toBeInTheDocument();
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('ao enviar: a tela vira a de link expirado', async () => {
      mockApi({ [`GET ${DETAILS}`]: () => details(), [`POST ${LOGIN}`]: () => problem(410, 'INTERACTION_EXPIRED') });
      const user = userEvent.setup();
      open();
      await screen.findByLabelText('E-mail');
      await fillLogin(user, 'ana@exemplo.com', 'segredo-123');
      await user.click(screen.getByRole('button', { name: 'Entrar' }));
      expect(await screen.findByRole('heading', { level: 1, name: 'Link de entrada expirado' })).toBeInTheDocument();
    });
  });

  it('Cancelar avisa o Core e volta ao app', async () => {
    const assign = vi.spyOn(navigation, 'assign').mockImplementation(() => undefined);
    mockApi({ [`GET ${DETAILS}`]: () => details(), [`POST ${ABORT}`]: () => jsonResponse({ redirectTo: 'http://localhost:5176/auth/callback?error=access_denied' }) });
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('http://localhost:5176/auth/callback?error=access_denied'));
  });

  it('falha de rede ao abrir: oferece tentar de novo', async () => {
    let attempt = 0;
    mockApi({
      [`GET ${DETAILS}`]: () => {
        attempt += 1;
        if (attempt === 1) throw new TypeError('network');
        return details();
      },
    });
    const user = userEvent.setup();
    open();
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/Sem conexão/)).toBeInTheDocument();
    await user.click(within(alert).getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByLabelText('E-mail')).toBeInTheDocument();
  });
});
