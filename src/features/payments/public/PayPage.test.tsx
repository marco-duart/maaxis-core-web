import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { FAKE_TOKEN, publicLink } from '@/test/payments-fixtures';
import { renderWithProviders } from '@/test/render';
import { fakeAuth } from '@/test/auth';

const PATH = `/api/v1/public/payment-links/${FAKE_TOKEN}`;
const PAY = `${PATH}/pay`;
const open = (auth = fakeAuth({ signedIn: false })) => renderWithProviders(<App />, { route: `/pagar/${FAKE_TOKEN}`, auth });

// documento de teste calculado em runtime (dígitos verificadores válidos, sem ser de ninguém)
function cpf(base: string): string {
  const dv = (n: number[], start: number) => {
    const sum = n.reduce((a, v, i) => a + v * (start - i), 0) % 11;
    return sum < 2 ? 0 : 11 - sum;
  };
  const d = base.split('').map(Number);
  const d1 = dv(d, 10);
  return `${base}${d1}${dv([...d, d1], 11)}`;
}
const CPF = cpf('987654321');

const pix = { method: 'PIX' as const, expiresAt: '2099-12-15T12:00:00.000Z', pix: { qrCode: '00020126-copia-e-cola-de-mentira' } };
const boleto = { method: 'BOLETO' as const, expiresAt: null, boleto: { digitableLine: '11111.22222 33333.444444 55555.666666 7 88880000004990', barcode: '11112222333344445555666677778888', pdfUrl: 'https://exemplo.test/boleto.pdf', dueDate: '2026-12-11' } };

afterEach(() => {
  vi.useRealTimers();
  document.head.querySelectorAll('meta[name=robots][data-test]').forEach((m) => m.remove());
});

describe('página pública de pagamento: situações do link', () => {
  it('ACTIVE: logo, nome, descrição, valor em reais, validade e o formulário; sem menu do portal', async () => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ org: { name: 'Pastelaria do Zé', logoUrl: 'https://res.cloudinary.com/x/logo.png' } })) });
    open();
    expect(await screen.findByRole('heading', { level: 1, name: 'Pastelaria do Zé' })).toBeInTheDocument();
    expect(screen.getByText('Pedido 123')).toBeInTheDocument();
    expect(screen.getByText('R$ 49,90')).toBeInTheDocument();
    expect(screen.getByText(/Link válido até/)).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Dados para pagar' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).toBeNull();
    // `noindex` e Referrer-Policy por meta, só enquanto a página está aberta
    expect(document.head.querySelector('meta[name=robots]')?.getAttribute('content')).toContain('noindex');
    expect(document.head.querySelector('meta[name=referrer]')?.getAttribute('content')).toBe('no-referrer');
  });

  it('não manda o token do portal na chamada pública, mesmo com a pessoa logada', async () => {
    const api = mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()) });
    const auth = fakeAuth({ signedIn: true });
    open(auth);
    await screen.findByText('R$ 49,90');
    expect(api.last(`GET ${PATH}`)?.headers.get('Authorization')).toBeNull();
    expect(auth.accessToken).not.toHaveBeenCalled();
  });

  it.each([
    ['PAID', 'Pagamento recebido. Obrigado!'],
    ['EXPIRED', 'Este link venceu'],
    ['CANCELED', 'Este link foi cancelado'],
    ['REFUNDED', 'Este pagamento foi devolvido'],
  ] as const)('%s: mensagem clara e nenhum formulário', async (status, title) => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ status })) });
    open();
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.queryByRole('button', { name: /Gerar/ })).toBeNull();
  });

  it('404: "Link não encontrado" genérico, sem pista do motivo', async () => {
    mockApi({ [`GET ${PATH}`]: () => problem(404, 'NOT_FOUND') });
    open();
    expect(await screen.findByText('Link não encontrado')).toBeInTheDocument();
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('429: pede para aguardar usando o Retry-After', async () => {
    mockApi({ [`GET ${PATH}`]: () => new Response(JSON.stringify({ type: 'about:blank', title: 'x', status: 429, code: 'RATE_LIMITED', detail: 'x', requestId: 'r' }), { status: 429, headers: { 'content-type': 'application/problem+json', 'Retry-After': '300' } }) });
    open();
    expect(await screen.findByText('Muitas tentativas, aguarde um pouco')).toBeInTheDocument();
    expect(screen.getByText('Tente de novo em 5 minutos.')).toBeInTheDocument();
  });

  it('503: erro com "Tentar de novo" que consulta de novo', async () => {
    let fail = true;
    const api = mockApi({ [`GET ${PATH}`]: () => (fail ? problem(503, 'SERVICE_UNAVAILABLE') : jsonResponse(publicLink())) });
    const u = userEvent.setup();
    open();
    expect(await screen.findByText('Não foi possível carregar agora')).toBeInTheDocument();
    fail = false;
    await u.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('R$ 49,90')).toBeInTheDocument();
    expect(api.count(`GET ${PATH}`)).toBe(2);
  });
});

describe('gerar o pagamento', () => {
  it('Pix: envia só dígitos e mostra o QR (imagem do servidor) e o copia-e-cola; some o formulário', async () => {
    const post = vi.fn<(b: unknown) => Response>(() => jsonResponse({ status: 'PENDING', pending: { ...pix, pix: { ...pix.pix, qrCodeImageBase64: 'iVBORw0KGgo=' } } }));
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()), [`POST ${PAY}`]: post });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    expect(screen.getByLabelText(/CPF ou CNPJ/)).toHaveValue(`${CPF.slice(0, 3)}.${CPF.slice(3, 6)}.${CPF.slice(6, 9)}-${CPF.slice(9)}`);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.type(screen.getByLabelText(/Telefone/), '62999991234');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByRole('heading', { name: 'Pague com Pix' })).toHaveFocus();
    expect(post).toHaveBeenCalledWith({ method: 'PIX', payer: { name: 'Maria Teste', document: { type: 'CPF', number: CPF }, email: 'maria@exemplo.com', phone: '+5562999991234' } });
    expect(screen.getByAltText(/QR Code do Pix/)).toHaveAttribute('src', 'data:image/png;base64,iVBORw0KGgo=');
    expect(screen.getByDisplayValue('00020126-copia-e-cola-de-mentira')).toBeInTheDocument();
    expect(screen.getByText(/Este Pix vale até/)).toBeInTheDocument();
    expect(screen.queryByRole('form')).toBeNull();
    // os dados de quem paga não ficam guardados em lugar nenhum
    expect(JSON.stringify(window.localStorage)).not.toContain(CPF);
    expect(JSON.stringify(window.sessionStorage)).not.toContain(CPF);
    expect(document.body.textContent).not.toContain('Maria Teste');
  });

  it('Pix sem imagem: só o copia-e-cola, e o botão copia o código', async () => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ pending: pix })) });
    const u = userEvent.setup();
    const writeText = vi.fn<(t: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    open();
    expect(await screen.findByRole('heading', { name: 'Pague com Pix' })).toBeInTheDocument(); // reabre direto o Pix já gerado
    expect(screen.queryByRole('img')).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Copiar código Pix' }));
    expect(writeText).toHaveBeenCalledWith(pix.pix.qrCode);
    expect(await screen.findByText(/Código copiado/)).toBeInTheDocument();
  });

  it('boleto: o endereço só aparece no boleto, o CEP tem máscara e o corpo leva dígitos', async () => {
    const post = vi.fn<(b: unknown) => Response>(() => jsonResponse({ status: 'PENDING', pending: boleto }));
    const api = mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()), [`POST ${PAY}`]: post });
    const u = userEvent.setup();
    open();
    await screen.findByLabelText(/Seu nome completo/);
    expect(screen.queryByLabelText(/CEP/)).toBeNull();
    await u.click(screen.getByRole('radio', { name: 'Boleto' }));
    await u.type(screen.getByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.click(screen.getByRole('button', { name: 'Gerar boleto' }));
    expect(await screen.findByText('Informe o CEP com 8 números.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    await u.type(screen.getByLabelText(/CEP/), '74000000');
    expect(screen.getByLabelText(/CEP/)).toHaveValue('74000-000');
    await u.type(screen.getByLabelText('Rua', { exact: false }), 'Rua das Flores');
    await u.type(screen.getByLabelText(/Número/), '10');
    await u.type(screen.getByLabelText(/Bairro/), 'Centro');
    await u.type(screen.getByLabelText(/Cidade/), 'Goiânia');
    await u.selectOptions(screen.getByLabelText(/Estado/), 'GO');
    await u.click(screen.getByRole('button', { name: 'Gerar boleto' }));
    expect(await screen.findByRole('heading', { name: 'Pague com boleto' })).toBeInTheDocument();
    expect(post.mock.calls[0]?.[0]).toMatchObject({ method: 'BOLETO', payer: { address: { zipCode: '74000000', state: 'GO', street: 'Rua das Flores' } } });
    // nenhuma consulta de CEP em serviço de fora
    expect(api.calls.every((c) => !c.route.includes('viacep'))).toBe(true);
    expect(screen.getByText('Vence em 11/12/2026.', { exact: false })).toBeInTheDocument();
    expect(screen.getByDisplayValue(boleto.boleto.digitableLine)).toBeInTheDocument();
    expect(screen.getByDisplayValue(boleto.boleto.barcode)).toBeInTheDocument();
    const pdf = screen.getByRole('link', { name: 'Abrir boleto (PDF)' });
    expect(pdf).toHaveAttribute('href', boleto.boleto.pdfUrl);
    expect(pdf).toHaveAttribute('target', '_blank');
    expect(pdf).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('boleto com PDF que não é https: o botão não aparece', async () => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ pending: { ...boleto, boleto: { ...boleto.boleto, pdfUrl: 'http://exemplo.test/b.pdf' } } })) });
    open();
    await screen.findByRole('heading', { name: 'Pague com boleto' });
    expect(screen.queryByRole('link', { name: /PDF/ })).toBeNull();
  });

  it('CPF com dígito verificador errado é barrado no cliente', async () => {
    const post = vi.fn(() => jsonResponse({ status: 'PENDING', pending: pix }));
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()), [`POST ${PAY}`]: post });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), '12345678900');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByText('CPF inválido.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('Pix: o e-mail é obrigatório (sem "opcional"), barrado no cliente com erro ligado ao campo', async () => {
    const post = vi.fn(() => jsonResponse({ status: 'PENDING', pending: pix }));
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()), [`POST ${PAY}`]: post });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    expect(screen.queryByText(/E-mail \(opcional\)/)).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    const message = await screen.findByText('Informe o e-mail para pagar com Pix.');
    const email = screen.getByLabelText(/E-mail/);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Informe o e-mail para pagar com Pix.');
    expect(message).toHaveAttribute('role', 'alert');
    expect(post).not.toHaveBeenCalled();
  });

  it('boleto: o e-mail segue opcional e o pedido sai sem ele', async () => {
    const post = vi.fn<(b: unknown) => Response>(() => jsonResponse({ status: 'PENDING', pending: boleto }));
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink()), [`POST ${PAY}`]: post });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('radio', { name: 'Boleto' }));
    expect(screen.getByLabelText('E-mail (opcional)')).toBeInTheDocument();
    await u.type(screen.getByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/CEP/), '74000000');
    await u.type(screen.getByLabelText('Rua', { exact: false }), 'Rua das Flores');
    await u.type(screen.getByLabelText(/Número/), '10');
    await u.type(screen.getByLabelText(/Bairro/), 'Centro');
    await u.type(screen.getByLabelText(/Cidade/), 'Goiânia');
    await u.selectOptions(screen.getByLabelText(/Estado/), 'GO');
    await u.click(screen.getByRole('button', { name: 'Gerar boleto' }));
    expect(await screen.findByRole('heading', { name: 'Pague com boleto' })).toBeInTheDocument();
    expect(post.mock.calls[0]?.[0]).not.toHaveProperty('payer.email');
  });

  it('422 de payer.email (Pix sem e-mail, vindo do servidor) aparece junto ao campo, que ganha o foco', async () => {
    mockApi({
      [`GET ${PATH}`]: () => jsonResponse(publicLink()),
      [`POST ${PAY}`]: () => problem(422, 'VALIDATION_ERROR', { errors: [{ path: 'payer.email', message: 'payer.email is required for PIX' }] }),
    });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByText('Confira o e-mail: o pagamento não aceitou este dado.')).toBeInTheDocument();
    expect(screen.queryByText(/is required/)).toBeNull();
    const email = screen.getByLabelText(/E-mail/);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveFocus();
  });

  it('422 do servidor aponta o campo com o rótulo em português (e foca nele)', async () => {
    mockApi({
      [`GET ${PATH}`]: () => jsonResponse(publicLink()),
      [`POST ${PAY}`]: () => problem(422, 'VALIDATION_ERROR', { errors: [{ path: 'payer.document.number', message: 'documento rejeitado pelo provedor' }] }),
    });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByText('Confira o CPF ou CNPJ: o pagamento não aceitou este dado.')).toBeInTheDocument();
    expect(screen.queryByText(/provedor/)).toBeNull();
    expect(screen.getByLabelText(/CPF ou CNPJ/)).toHaveFocus();
  });

  it('429 ao gerar: "Muitas tentativas, aguarde um pouco"', async () => {
    mockApi({
      [`GET ${PATH}`]: () => jsonResponse(publicLink()),
      [`POST ${PAY}`]: () => new Response(JSON.stringify({ type: 'about:blank', title: 'x', status: 429, code: 'RATE_LIMITED', detail: 'x', requestId: 'r' }), { status: 429, headers: { 'content-type': 'application/problem+json', 'Retry-After': '1800' } }),
    });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByText(/Muitas tentativas, aguarde um pouco \(30 minutos\)/)).toBeInTheDocument();
  });

  it('409 INVALID_STATE (o link mudou): consulta a página de novo e mostra a nova situação', async () => {
    let status: 'ACTIVE' | 'PAID' = 'ACTIVE';
    mockApi({
      [`GET ${PATH}`]: () => jsonResponse(publicLink({ status })),
      [`POST ${PAY}`]: () => {
        status = 'PAID';
        return problem(409, 'INVALID_STATE', { linkStatus: 'PAID' });
      },
    });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByText('Pagamento recebido. Obrigado!')).toBeInTheDocument();
  });

  it('202 PROCESSING: "Estamos gerando o seu pagamento…" e consulta de novo até aparecer o Pix', async () => {
    let ready = false;
    const api = mockApi({
      [`GET ${PATH}`]: () => jsonResponse(publicLink(ready ? { pending: pix } : {})),
      [`POST ${PAY}`]: () => {
        ready = true;
        return jsonResponse({ status: 'PROCESSING', pending: null }, 202);
      },
    });
    const u = userEvent.setup();
    open();
    await u.type(await screen.findByLabelText(/Seu nome completo/), 'Maria Teste');
    await u.type(screen.getByLabelText(/CPF ou CNPJ/), CPF);
    await u.type(screen.getByLabelText(/E-mail/), 'maria@exemplo.com');
    await u.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(await screen.findByRole('heading', { name: 'Pague com Pix' })).toBeInTheDocument();
    expect(api.count(`GET ${PATH}`)).toBeGreaterThanOrEqual(2);
  });

  it('"Gerar um novo pagamento" depois que o Pix venceu', async () => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ pending: { ...pix, expiresAt: '2020-01-01T00:00:00.000Z' } })) });
    const u = userEvent.setup();
    open();
    expect(await screen.findByText('Este Pix venceu. Gere um novo para pagar.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Já paguei' })).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Gerar um novo pagamento' }));
    expect(await screen.findByRole('form', { name: 'Dados para pagar' })).toBeInTheDocument();
  });
});

describe('conferir o pagamento do Pix', () => {
  const setupPolling = (statusOf: () => 'ACTIVE' | 'PAID') => {
    vi.useFakeTimers({ shouldAdvanceTime: false, toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
    return mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink(statusOf() === 'PAID' ? { status: 'PAID' } : { pending: pix })) });
  };
  const tick = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  it('confere a cada 5 s e passa a "Pago" sozinho quando o status muda', async () => {
    let status: 'ACTIVE' | 'PAID' = 'ACTIVE';
    const api = setupPolling(() => status);
    open();
    await tick(10);
    expect(screen.getByRole('heading', { name: 'Pague com Pix' })).toBeInTheDocument();
    const initial = api.count(`GET ${PATH}`);
    await tick(5000);
    expect(api.count(`GET ${PATH}`)).toBe(initial + 1);
    await tick(5000);
    expect(api.count(`GET ${PATH}`)).toBe(initial + 2);
    status = 'PAID';
    await tick(5000);
    expect(screen.getByText('Pagamento recebido. Obrigado!')).toBeInTheDocument();
    const after = api.count(`GET ${PATH}`);
    await tick(20_000);
    expect(api.count(`GET ${PATH}`)).toBe(after); // parou de conferir
  });

  it('para sozinho depois de 2 minutos e avisa que agora só vale o botão', async () => {
    const api = setupPolling(() => 'ACTIVE');
    open();
    await tick(10);
    const initial = api.count(`GET ${PATH}`);
    await tick(121_000);
    const total = api.count(`GET ${PATH}`) - initial;
    expect(total).toBeGreaterThanOrEqual(22);
    expect(total).toBeLessThanOrEqual(25);
    expect(screen.getByText(/Paramos de conferir sozinhos/)).toBeInTheDocument();
    const stopped = api.count(`GET ${PATH}`);
    await tick(30_000);
    expect(api.count(`GET ${PATH}`)).toBe(stopped);
  });

  it('não confere enquanto a aba está escondida', async () => {
    const api = setupPolling(() => 'ACTIVE');
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    open();
    await tick(10);
    const initial = api.count(`GET ${PATH}`);
    await tick(30_000);
    expect(api.count(`GET ${PATH}`)).toBe(initial);
    visibility.mockReturnValue('visible');
    await tick(5000);
    expect(api.count(`GET ${PATH}`)).toBe(initial + 1);
  });

  it('"Já paguei" consulta de novo; ainda ativo → avisa que não chegou, pago → "Pagamento recebido"', async () => {
    let status: 'ACTIVE' | 'PAID' = 'ACTIVE';
    const api = mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink(status === 'PAID' ? { status: 'PAID' } : { pending: pix })) });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Já paguei' }));
    expect(await screen.findByText(/Ainda não recebemos o pagamento/)).toBeInTheDocument();
    status = 'PAID';
    await u.click(screen.getByRole('button', { name: 'Já paguei' }));
    expect(await screen.findByText('Pagamento recebido. Obrigado!')).toBeInTheDocument();
    expect(api.count(`GET ${PATH}`)).toBe(3);
  });

  it('o resultado fica num aria-live para leitor de tela', async () => {
    mockApi({ [`GET ${PATH}`]: () => jsonResponse(publicLink({ pending: pix })) });
    open();
    const button = await screen.findByRole('button', { name: 'Já paguei' });
    const live = within(button.parentElement as HTMLElement).getAllByRole('status');
    expect(live.some((n) => n.getAttribute('aria-live') === 'polite')).toBe(true);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Pague com Pix' })).toHaveFocus());
  });
});
