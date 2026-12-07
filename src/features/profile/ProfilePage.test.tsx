import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useToastStore } from '@/stores/toast.store';
import { orgItem, user } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

vi.mock('@/features/uploads/upload-image', async (original) => ({ ...(await original<typeof import('@/features/uploads/upload-image')>()), uploadImage: vi.fn(async () => ({ url: 'https://res.cloudinary.com/x/foto.webp', publicId: 'x/foto' })) }));

afterEach(() => useToastStore.setState({ toasts: [] }));

function setup(me = user(), extra: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({ 'GET /api/v1/me': () => jsonResponse(me), 'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem()] }), ...extra });
}
const open = () => renderWithProviders(<App />, { route: '/perfil' });

describe('perfil', () => {
  it('salva nome e WhatsApp só com os dígitos', async () => {
    const api = setup(user(), { 'PATCH /api/v1/me': (b) => jsonResponse(user({ ...(b as object) })) });
    const user_ = userEvent.setup();
    open();
    const name = await screen.findByLabelText('Seu nome');
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    await user_.clear(name);
    await user_.type(name, 'Ana Maria');
    await user_.type(screen.getByLabelText(/WhatsApp/), '62999991234');
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Dados salvos.')).toBeInTheDocument();
    expect(api.last('PATCH /api/v1/me')?.body).toEqual({ name: 'Ana Maria', phone: '62999991234' });
  });

  it('WhatsApp inválido não chama o Core', async () => {
    const api = setup();
    const user_ = userEvent.setup();
    open();
    await user_.type(await screen.findByLabelText(/WhatsApp/), '123');
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Confira o WhatsApp (com DDD).')).toBeInTheDocument();
    expect(api.count('PATCH /api/v1/me')).toBe(0);
  });

  it('troca a foto e remove a foto', async () => {
    const api = setup(user(), { 'PATCH /api/v1/me': (b) => jsonResponse(user({ avatarUrl: (b as { avatarUrl: string | null }).avatarUrl })) });
    const user_ = userEvent.setup();
    open();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    await user_.upload(await screen.findByLabelText('Escolher a sua foto'), file);
    expect(await screen.findByText('Foto atualizada.')).toBeInTheDocument();
    expect(api.last('PATCH /api/v1/me')?.body).toEqual({ avatarUrl: 'https://res.cloudinary.com/x/foto.webp' });
    await user_.click(await screen.findByRole('button', { name: 'Remover foto' }));
    expect(await screen.findByText('Foto removida.')).toBeInTheDocument();
    expect(api.last('PATCH /api/v1/me')?.body).toEqual({ avatarUrl: null });
  });

  it('arquivo que não é imagem é recusado na tela', async () => {
    const api = setup();
    const user_ = userEvent.setup({ applyAccept: false });
    open();
    await user_.upload(await screen.findByLabelText('Escolher a sua foto'), new File(['x'], 'doc.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('Escolha uma foto ou imagem.')).toBeInTheDocument();
    expect(api.count('PATCH /api/v1/me')).toBe(0);
  });

  it('e-mail ainda não confirmado: aviso para procurar o e-mail, sem prometer reenvio', async () => {
    setup(user({ emailVerified: false }));
    open();
    expect(await screen.findByText('Não confirmado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reenviar/i })).toBeNull();
  });
});

describe('trocar o e-mail', () => {
  async function fillEmail(user_: ReturnType<typeof userEvent.setup>) {
    await user_.click(await screen.findByRole('button', { name: 'Trocar e-mail' }));
    await user_.type(screen.getByLabelText('Novo e-mail'), 'nova@exemplo.com');
    await user_.type(screen.getByLabelText('Sua senha'), 'minha-senha-1');
    await user_.click(screen.getByRole('button', { name: 'Enviar o link' }));
  }

  it('202: avisa que a troca só vale ao clicar no link e o e-mail mostrado continua o antigo', async () => {
    const api = setup(user(), { 'POST /api/v1/me/email': () => new Response(null, { status: 202 }) });
    const user_ = userEvent.setup();
    open();
    await fillEmail(user_);
    expect(await screen.findByText('Mandamos um link para nova@exemplo.com. A troca só vale quando você clicar nele.')).toBeInTheDocument();
    expect(api.last('POST /api/v1/me/email')?.body).toEqual({ newEmail: 'nova@exemplo.com', password: 'minha-senha-1' });
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument();
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'Senha incorreta.'],
    [409, 'EMAIL_TAKEN', 'Esse e-mail já é de outra conta.'],
    [403, 'EMAIL_NOT_VERIFIED', 'Confirme o seu e-mail atual antes de trocá-lo.'],
    [429, 'RATE_LIMITED', 'Muitos pedidos. Tente de novo em uma hora.'],
  ])('%i %s vira mensagem simples', async (status, code, text) => {
    setup(user(), { 'POST /api/v1/me/email': () => problem(status, code) });
    const user_ = userEvent.setup();
    open();
    await fillEmail(user_);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('cancelar fecha o formulário', async () => {
    setup();
    const user_ = userEvent.setup();
    open();
    await user_.click(await screen.findByRole('button', { name: 'Trocar e-mail' }));
    await user_.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Trocar e-mail' })).toBeInTheDocument());
  });
});
