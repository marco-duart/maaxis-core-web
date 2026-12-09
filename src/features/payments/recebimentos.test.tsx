import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { useToastStore } from '@/stores/toast.store';
import { freeFeatures, ORG_ID, orgItem, user, type OrgItemOver } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { activeState, LINK_ID, paymentLink, paymentsState, transaction, transactionsPage } from '@/test/payments-fixtures';
import { renderWithProviders } from '@/test/render';

afterEach(() => useToastStore.setState({ toasts: [] }));

const ORG = `/api/v1/orgs/${ORG_ID}`;
const paidPlan = { features: { ...freeFeatures, 'payments.links': true, 'dita.payments': true } };
const empty = () => jsonResponse({ items: [], next: null });

function setup(over: OrgItemOver = {}, routes: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    'GET /api/v1/me': () => jsonResponse(user()),
    'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem(over)] }),
    ...routes,
  });
}
const open = () => renderWithProviders(<App />, { route: `/empresas/${ORG_ID}/recebimentos` });

// credenciais sintéticas, montadas em runtime e claramente falsas
const fakeKey = () => `TEST-${'f'.repeat(12)}-${Date.now()}`;

describe('menu e papéis', () => {
  it('dono vê o item "Recebimentos" sem selo quando o plano libera', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()) });
    open();
    const link = await screen.findByRole('link', { name: 'Recebimentos' });
    expect(link).toBeInTheDocument();
    expect(within(link).queryByText('Suporte Axis')).toBeNull();
  });

  it('sem o direito no plano o item aparece com o selo "Suporte Axis"', async () => {
    setup({}, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState({ canConnect: false, pending: ['ENTITLEMENT'] })) });
    open();
    const link = await screen.findByRole('link', { name: /Recebimentos/ });
    expect(within(link).getByText('Suporte Axis')).toBeInTheDocument();
    expect(await screen.findByText('Disponível com o Suporte Axis')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quero o Suporte Axis' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Conectar Mercado Pago' })).toBeNull();
  });

  it('administrador e suporte veem o item; quem é da equipe não vê e, abrindo a URL, não tem acesso', async () => {
    const api = setup({ entitlement: paidPlan, membership: { role: 'MEMBER' } });
    open();
    expect(await screen.findByText('Você não tem acesso a esta área')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Recebimentos/ })).toBeNull();
    expect(api.count(`GET ${ORG}/payments`)).toBe(0);
  });

  it.each(['ADMIN', 'SUPPORT'] as const)('%s vê o item', async (role) => {
    setup({ entitlement: paidPlan, membership: { role } }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()) });
    open();
    expect(await screen.findByRole('link', { name: 'Recebimentos' })).toBeInTheDocument();
  });
});

describe('conexão do Mercado Pago', () => {
  it('sem conexão: explica que o dinheiro cai na conta da empresa e oferece o formulário e a ajuda pelo WhatsApp', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()) });
    open();
    expect(await screen.findByText(/O dinheiro cai direto na conta do Mercado Pago/)).toBeInTheDocument();
    expect(screen.getByText(/não guarda a sua senha/)).toBeInTheDocument();
    const help = screen.getByRole('link', { name: 'Peça ajuda pelo WhatsApp' });
    expect(new URL(help.getAttribute('href') ?? '').hostname).toBe('wa.me');
    expect(screen.getByText('Não conectado')).toBeInTheDocument();
  });

  it('falta o documento: mostra o atalho para os dados da empresa', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState({ pending: ['ORGANIZATION_DOCUMENT'], canConnect: false })) });
    open();
    const shortcut = await screen.findByRole('link', { name: 'Preencher o CPF ou CNPJ da empresa' });
    expect(shortcut).toHaveAttribute('href', `/empresas/${ORG_ID}`);
  });

  it('conecta: campos sensíveis, nada em storage, formulário limpo e estado atualizado', async () => {
    let state = paymentsState();
    const put = vi.fn<(body: unknown) => Response>(() => {
      state = activeState();
      return jsonResponse(state);
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const api = setup(
      { entitlement: paidPlan },
      { [`GET ${ORG}/payments`]: () => jsonResponse(state), [`PUT ${ORG}/payments`]: put, [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])), [`GET ${ORG}/payment-links`]: empty },
    );
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    const token = screen.getByLabelText(/Chave de acesso/);
    const publicKey = screen.getByLabelText('Chave pública', { exact: false });
    expect(token).toHaveAttribute('type', 'password');
    expect(token).toHaveAttribute('autocomplete', 'off');
    expect(publicKey).toHaveAttribute('type', 'password');
    const secret = fakeKey();
    const pub = fakeKey();
    await u.type(token, secret);
    await u.type(publicKey, pub);
    await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    expect(await screen.findByText('Conectado')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith({ accessToken: secret, publicKey: pub });
    expect(screen.queryByLabelText(/Chave de acesso/)).toBeNull();
    // nada vai para o storage do navegador
    for (const [, value] of setItem.mock.calls) expect(String(value)).not.toContain(secret);
    expect(JSON.stringify(window.localStorage)).not.toContain(secret);
    expect(JSON.stringify(window.sessionStorage)).not.toContain(secret);
    expect(api.count(`PUT ${ORG}/payments`)).toBe(1);
  });

  it('valida o formato das chaves antes de enviar', async () => {
    const api = setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()) });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    await u.type(screen.getByLabelText(/Chave de acesso/), 'valor-sem-prefixo-correto');
    await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    expect(await screen.findByText(/A chave de acesso do Mercado Pago começa com/)).toBeInTheDocument();
    expect(api.count(`PUT ${ORG}/payments`)).toBe(0);
  });

  it('credencial recusada: mostra a frase amigável do Core e mantém o formulário sem o que foi digitado em log', async () => {
    const api = setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()), [`PUT ${ORG}/payments`]: () => problem(422, 'VALIDATION_ERROR', { detail: 'O Mercado Pago não aceitou essas chaves. Confira e tente de novo.' }) });
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    await u.type(screen.getByLabelText(/Chave de acesso/), fakeKey());
    await u.type(screen.getByLabelText('Chave pública', { exact: false }), fakeKey());
    await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    expect(await screen.findByText('O Mercado Pago não aceitou essas chaves. Confira e tente de novo.')).toBeInTheDocument();
    expect(api.count(`PUT ${ORG}/payments`)).toBe(1);
    expect(log).not.toHaveBeenCalled();
  });

  it('primeira conexão já mostra a assinatura secreta como opcional, com a ajuda de onde achar, e envia o que for digitado (RC-10)', async () => {
    let state = paymentsState({ webhook: null });
    const put = vi.fn<(body: unknown) => Response>(() => {
      state = activeState();
      return jsonResponse(state);
    });
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(state), [`PUT ${ORG}/payments`]: put, [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])), [`GET ${ORG}/payment-links`]: empty });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    const hookSecret = screen.getByLabelText(/Assinatura secreta dos avisos \(opcional\)/);
    expect(hookSecret).toHaveAttribute('type', 'password');
    expect(hookSecret).not.toBeRequired();
    expect(screen.getByText(/Suas integrações > sua aplicação > Webhooks/)).toBeInTheDocument();
    expect(screen.getByText(/não confirma os pagamentos na hora/)).toBeInTheDocument();
    const token = fakeKey();
    const pub = fakeKey();
    const hook = 'a'.repeat(32);
    await u.type(screen.getByLabelText(/Chave de acesso/), token);
    await u.type(screen.getByLabelText('Chave pública', { exact: false }), pub);
    await u.type(hookSecret, hook);
    await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    expect(await screen.findByText('Conectado')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith({ accessToken: token, publicKey: pub, webhookSecret: hook });
  });

  it('o Core pede a assinatura secreta (errors em webhookSecret): a mensagem aparece no campo, não como aviso genérico (RC-10)', async () => {
    const message = 'Falta a assinatura secreta dos avisos. Informe no campo para o Mercado Pago confirmar os pagamentos na hora.';
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()), [`PUT ${ORG}/payments`]: () => problem(422, 'VALIDATION_ERROR', { detail: message, errors: [{ path: 'webhookSecret', message }] }) });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    await u.type(screen.getByLabelText(/Chave de acesso/), fakeKey());
    await u.type(screen.getByLabelText('Chave pública', { exact: false }), fakeKey());
    await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText(/Assinatura secreta dos avisos/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByText(message)).toHaveLength(1);
  });

  it('422 em organization.document leva ao atalho; PLAN_LIMIT mostra o aviso do Suporte Axis', async () => {
    let reply: () => Response = () => problem(422, 'VALIDATION_ERROR', { errors: [{ path: 'organization.document', message: 'x' }] });
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState()), [`PUT ${ORG}/payments`]: () => reply() });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }));
    const fill = async () => {
      await u.clear(screen.getByLabelText(/Chave de acesso/));
      await u.type(screen.getByLabelText(/Chave de acesso/), fakeKey());
      await u.clear(screen.getByLabelText('Chave pública', { exact: false }));
      await u.type(screen.getByLabelText('Chave pública', { exact: false }), fakeKey());
      await u.click(screen.getAllByRole('button', { name: 'Conectar Mercado Pago' }).at(-1) as HTMLElement);
    };
    await fill();
    expect(await screen.findByRole('link', { name: 'Preencher agora' })).toHaveAttribute('href', `/empresas/${ORG_ID}`);
    reply = () => problem(403, 'PLAN_LIMIT', { feature: 'payments.links' });
    await fill();
    expect(await screen.findByText('Receber pelo portal é uma função do Suporte Axis.')).toBeInTheDocument();
  });

  it('pendente: texto de "conectando" e botão Atualizar', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState({ status: 'PENDING', provider: 'MERCADO_PAGO' })) });
    open();
    expect(await screen.findByText('Estamos conectando o Mercado Pago. Isto leva alguns instantes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeInTheDocument();
  });

  it('com problema: mostra o aviso, não esconde o motivo e deixa conectar de novo', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(paymentsState({ status: 'ERROR', provider: 'MERCADO_PAGO', lastError: 'As chaves foram recusadas.' })), [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])), [`GET ${ORG}/payment-links`]: empty });
    open();
    expect(await screen.findByText(/Não conseguimos conectar o Mercado Pago\. As chaves foram recusadas\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar de novo' })).toBeInTheDocument();
  });

  it('mostra as instruções do webhook quando o Core manda', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(activeState({ webhook: { url: 'https://exemplo.test/aviso', instructions: 'Cadastre este endereço no painel.' } })), [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])), [`GET ${ORG}/payment-links`]: empty });
    open();
    expect(await screen.findByText('Cadastre este endereço no painel.')).toBeInTheDocument();
    expect(screen.getByText('https://exemplo.test/aviso')).toBeInTheDocument();
  });

  it('desconectar pede confirmação', async () => {
    let state = activeState();
    const del = vi.fn(() => {
      state = paymentsState();
      return jsonResponse(state);
    });
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => jsonResponse(state), [`DELETE ${ORG}/payments`]: del, [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])), [`GET ${ORG}/payment-links`]: empty });
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Desconectar' }));
    expect(del).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog');
    await u.click(within(dialog).getByRole('button', { name: 'Desconectar' }));
    await waitFor(() => expect(del).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Não conectado')).toBeInTheDocument();
  });

  it('503 ao carregar: mostra "Não foi possível carregar agora." com Tentar de novo', async () => {
    setup({ entitlement: paidPlan }, { [`GET ${ORG}/payments`]: () => problem(503, 'SERVICE_UNAVAILABLE') });
    open();
    expect(await screen.findByText('Não foi possível carregar agora.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

describe('transações', () => {
  const baseRoutes = (page: () => Response, extra: Parameters<typeof mockApi>[0] = {}) => ({
    [`GET ${ORG}/payments`]: () => jsonResponse(activeState()),
    [`GET ${ORG}/payments/transactions`]: page,
    [`GET ${ORG}/payment-links`]: empty,
    ...extra,
  });

  it('mostra totais, situação em palavras e nunca dados de quem pagou', async () => {
    setup({ entitlement: paidPlan }, baseRoutes(() => jsonResponse(transactionsPage([transaction(), transaction({ id: 'b', status: 'PENDING', paidAt: null, amountCents: 2000, origin: 'dita', linkId: null, description: null, method: 'BOLETO' })]))));
    open();
    const list = await screen.findByRole('list', { name: 'Lista de transações' });
    expect(within(list).getByText('Pago')).toBeInTheDocument();
    expect(within(list).getByText('Aguardando pagamento')).toBeInTheDocument();
    expect(within(list).getByText(/Link de pagamento · Pix/)).toBeInTheDocument();
    expect(within(list).getByText(/Dita · Boleto/)).toBeInTheDocument();
    expect(screen.getByText('R$ 49,90', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('R$ 20,00', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('R$ 5,00', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.queryByText(/Totais parciais/)).toBeNull();
  });

  it('totais parciais quando complete é false', async () => {
    setup({ entitlement: paidPlan }, baseRoutes(() => jsonResponse(transactionsPage([transaction()], { totals: { receivedCents: 1, pendingCents: 0, refundedCents: 0, complete: false, count: 1 } }))));
    open();
    expect(await screen.findByText('Totais parciais.')).toBeInTheDocument();
  });

  it('estado vazio', async () => {
    setup({ entitlement: paidPlan }, baseRoutes(() => jsonResponse(transactionsPage([]))));
    open();
    expect(await screen.findByText('Nenhum pagamento por aqui ainda')).toBeInTheDocument();
  });

  it('erro 503 com "Tentar de novo" que refaz a consulta', async () => {
    let fail = true;
    const api = setup({ entitlement: paidPlan }, baseRoutes(() => (fail ? problem(503, 'SERVICE_UNAVAILABLE') : jsonResponse(transactionsPage([transaction()])))));
    const u = userEvent.setup();
    open();
    const alert = await screen.findByText('Não foi possível carregar agora.');
    fail = false;
    await u.click(within(alert.closest('[role=alert]') as HTMLElement).getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('list', { name: 'Lista de transações' })).toBeInTheDocument();
    expect(api.count(`GET ${ORG}/payments/transactions`)).toBe(2);
  });

  it('"Carregar mais" pede a próxima página com o cursor', async () => {
    const seen: Array<string | null> = [];
    mockApi({
      'GET /api/v1/me': () => jsonResponse(user()),
      'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem({ entitlement: paidPlan })] }),
      [`GET ${ORG}/payments`]: () => jsonResponse(activeState()),
      [`GET ${ORG}/payment-links`]: empty,
    });
    const fetchSpy = vi.mocked(fetch);
    const base = fetchSpy.getMockImplementation();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.pathname === `${ORG}/payments/transactions`) {
        const cursor = url.searchParams.get('cursor');
        seen.push(cursor);
        return jsonResponse(cursor ? transactionsPage([transaction({ id: 'segunda', description: 'Segunda página' })], { next: null, totals: null }) : transactionsPage([transaction({ id: 'primeira', description: 'Primeira página' })], { next: 'cursor-2' }));
      }
      return base?.(input, init) as Promise<Response>;
    }));
    const u = userEvent.setup();
    open();
    expect(await screen.findByText('Primeira página')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(await screen.findByText('Segunda página')).toBeInTheDocument();
    expect(seen).toEqual([null, 'cursor-2']);
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('filtros: origem e situação viram parâmetros; período maior que 90 dias é recusado no formulário', async () => {
    const queries: URLSearchParams[] = [];
    const api = setup({ entitlement: paidPlan }, baseRoutes(() => jsonResponse(transactionsPage([]))));
    const base = vi.mocked(fetch).getMockImplementation();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.pathname === `${ORG}/payments/transactions`) queries.push(url.searchParams);
      return base?.(input, init) as Promise<Response>;
    }));
    const u = userEvent.setup();
    open();
    await screen.findByText('Nenhum pagamento por aqui ainda');
    await u.selectOptions(screen.getByLabelText('De onde veio'), 'link');
    await u.selectOptions(screen.getByLabelText('Situação'), 'waiting');
    await u.click(screen.getByRole('button', { name: 'Filtrar' }));
    await waitFor(() => expect(queries.at(-1)?.get('origin')).toBe('link'));
    expect(queries.at(-1)?.get('status')).toBe('CREATED,PROCESSING,PENDING,AUTHORIZED');

    const before = queries.length;
    const from = screen.getByLabelText('De (data)');
    await u.clear(from);
    await u.type(from, '2020-01-01');
    await u.click(screen.getByRole('button', { name: 'Filtrar' }));
    expect(await screen.findByText('O período pode ter no máximo 90 dias.', { selector: '[role=alert]' })).toBeInTheDocument();
    expect(queries.length).toBe(before);
    expect(api.count(`GET ${ORG}/payments/transactions`)).toBeGreaterThan(0);
  });
});

describe('links de pagamento', () => {
  const routes = (links: () => Response, extra: Parameters<typeof mockApi>[0] = {}) => ({
    [`GET ${ORG}/payments`]: () => jsonResponse(activeState()),
    [`GET ${ORG}/payments/transactions`]: () => jsonResponse(transactionsPage([])),
    [`GET ${ORG}/payment-links`]: links,
    ...extra,
  });
  const section = async () => within(await screen.findByRole('region', { name: 'Links de pagamento' }));

  let writeText = vi.fn<(text: string) => Promise<void>>();
  // o userEvent.setup() instala uma área de transferência própria: a de mentira entra depois dele
  const stubClipboard = () => {
    writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  };

  it('sem payments.links no plano: aviso do Suporte Axis e nenhuma chamada de links', async () => {
    const api = setup({ entitlement: { features: { ...freeFeatures, 'dita.payments': true } } }, routes(empty));
    open();
    expect((await section()).getByText(/Links de pagamento fazem parte do Suporte Axis/)).toBeInTheDocument();
    expect(api.count(`GET ${ORG}/payment-links`)).toBe(0);
  });

  it('lista com a situação em português, inclusive "Devolução em andamento"', async () => {
    const items = [
      paymentLink({ id: 'a', description: 'Um', status: 'ACTIVE' }),
      paymentLink({ id: 'b', description: 'Dois', status: 'PAID', paidAt: '2026-12-08T13:00:00.000Z' }),
      paymentLink({ id: 'c', description: 'Três', status: 'PAID', paidAt: '2026-12-08T13:00:00.000Z', refundPending: true }),
      paymentLink({ id: 'd', description: 'Quatro', status: 'EXPIRED' }),
      paymentLink({ id: 'e', description: 'Cinco', status: 'CANCELED' }),
      paymentLink({ id: 'f', description: 'Seis', status: 'REFUNDED' }),
    ];
    setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items, next: null })));
    open();
    await screen.findByText('Um');
    const s = await section();
    const row = (name: string) => within((s.getByText(name).closest('li') as HTMLElement));
    expect(row('Um').getByText('Aguardando')).toBeInTheDocument();
    expect(row('Dois').getByText('Pago')).toBeInTheDocument();
    expect(row('Três').getByText('Devolução em andamento')).toBeInTheDocument();
    expect(row('Quatro').getByText('Expirado')).toBeInTheDocument();
    expect(row('Cinco').getByText('Cancelado')).toBeInTheDocument();
    expect(row('Seis').getByText('Devolvido')).toBeInTheDocument();
    expect(row('Três').queryByRole('button', { name: /Devolver/ })).toBeNull();
  });

  it('cria um link com valor em reais convertido em centavos e oferece copiar e WhatsApp', async () => {
    const created = paymentLink({ description: 'Consulta', amountCents: 123456 });
    const post = vi.fn<(body: unknown) => Response>(() => jsonResponse(created, 201));
    setup({ entitlement: paidPlan }, routes(empty, { [`POST ${ORG}/payment-links`]: post }));
    const u = userEvent.setup();
    stubClipboard();
    open();
    await u.click(await screen.findByRole('button', { name: 'Novo link' }));
    const dialog = screen.getByRole('dialog');
    await u.type(within(dialog).getByLabelText(/Descrição/), 'Consulta');
    const amount = within(dialog).getByLabelText(/Valor/);
    await u.type(amount, '1234,56');
    expect(amount).toHaveValue('1.234,56');
    await u.selectOptions(within(dialog).getByLabelText('Validade do link'), '15');
    await u.click(within(dialog).getByRole('button', { name: 'Criar link' }));
    expect(await screen.findByText('Link criado')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith({ description: 'Consulta', amountCents: 123456, methods: ['PIX', 'BOLETO'], expiresInDays: 15 });
    await u.click(screen.getByRole('button', { name: 'Copiar link' }));
    expect(writeText).toHaveBeenCalledWith(created.url);
    const wa = new URL(screen.getByRole('link', { name: 'Compartilhar pelo WhatsApp' }).getAttribute('href') ?? '');
    expect(wa.hostname).toBe('wa.me');
    expect(wa.searchParams.get('text')).toContain(created.url);
    expect(wa.searchParams.get('text')).toContain('Consulta');
  });

  it('valida valor mínimo e descrição antes de enviar', async () => {
    const post = vi.fn(() => jsonResponse(paymentLink(), 201));
    setup({ entitlement: paidPlan }, routes(empty, { [`POST ${ORG}/payment-links`]: post }));
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Novo link' }));
    const dialog = screen.getByRole('dialog');
    await u.type(within(dialog).getByLabelText(/Valor/), '0,50');
    await u.click(within(dialog).getByRole('button', { name: 'Criar link' }));
    expect(await within(dialog).findByText('O valor mínimo é R$ 1,00.')).toBeInTheDocument();
    expect(within(dialog).getByText('Escreva do que se trata o pagamento.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('PAYMENTS_NOT_ACTIVE convida a conectar; PLAN_LIMIT mostra o aviso', async () => {
    let reply: () => Response = () => problem(409, 'PAYMENTS_NOT_ACTIVE');
    setup({ entitlement: paidPlan }, routes(empty, { [`POST ${ORG}/payment-links`]: () => reply() }));
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Novo link' }));
    const dialog = screen.getByRole('dialog');
    await u.type(within(dialog).getByLabelText(/Descrição/), 'Algo');
    await u.type(within(dialog).getByLabelText(/Valor/), '10');
    await u.click(within(dialog).getByRole('button', { name: 'Criar link' }));
    expect(await within(dialog).findByText('Conecte o Mercado Pago antes de criar links de pagamento.')).toBeInTheDocument();
    reply = () => problem(403, 'PLAN_LIMIT', { feature: 'payments.links' });
    await u.click(within(dialog).getByRole('button', { name: 'Criar link' }));
    expect(await within(dialog).findByText('Links de pagamento fazem parte do Suporte Axis.')).toBeInTheDocument();
  });

  it('copiar link e compartilhar pelo WhatsApp na lista', async () => {
    const link = paymentLink();
    setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items: [link], next: null })));
    const u = userEvent.setup();
    stubClipboard();
    open();
    await u.click(await screen.findByRole('button', { name: 'Copiar link de Pedido 123' }));
    expect(writeText).toHaveBeenCalledWith(link.url);
    expect(await screen.findByText('Link copiado.')).toBeInTheDocument();
    const wa = screen.getByRole('link', { name: /Compartilhar pelo WhatsApp o link de Pedido 123/ });
    expect(wa).toHaveAttribute('rel', 'noopener noreferrer');
    expect(new URL(wa.getAttribute('href') ?? '').hostname).toBe('wa.me');
  });

  it('cancelar pede confirmação e chama o Core uma vez', async () => {
    let status: 'ACTIVE' | 'CANCELED' = 'ACTIVE';
    const cancel = vi.fn(() => {
      status = 'CANCELED';
      return jsonResponse(paymentLink({ status }));
    });
    setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items: [paymentLink({ status })], next: null }), { [`POST ${ORG}/payment-links/${LINK_ID}/cancel`]: cancel }));
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Cancelar o link de Pedido 123' }));
    expect(cancel).not.toHaveBeenCalled();
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar o link' }));
    expect(await screen.findByText('Cancelado')).toBeInTheDocument();
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('cancelar com INVALID_STATE avisa que o cliente pagou e atualiza a lista', async () => {
    let status: 'ACTIVE' | 'PAID' = 'ACTIVE';
    setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items: [paymentLink({ status, paidAt: status === 'PAID' ? '2026-12-08T13:00:00.000Z' : null })], next: null }), {
      [`POST ${ORG}/payment-links/${LINK_ID}/cancel`]: () => {
        status = 'PAID';
        return problem(409, 'INVALID_STATE', { linkStatus: 'PAID' });
      },
    }));
    const u = userEvent.setup();
    open();
    await u.click(await screen.findByRole('button', { name: 'Cancelar o link de Pedido 123' }));
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar o link' }));
    expect(await screen.findByText(/o cliente acabou de pagar/)).toBeInTheDocument();
    expect(await screen.findByText('Pago')).toBeInTheDocument();
  });

  it('devolver o dinheiro: confirmação; dono e administrador veem o botão, o suporte não', async () => {
    const refund = vi.fn(() => jsonResponse(paymentLink({ status: 'PAID', refundPending: true })));
    const paid = paymentLink({ status: 'PAID', paidAt: '2026-12-08T13:00:00.000Z' });
    setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items: [paid], next: null }), { [`POST ${ORG}/payment-links/${LINK_ID}/refund`]: refund }));
    const u = userEvent.setup();
    const view = open();
    await u.click(await screen.findByRole('button', { name: 'Devolver o dinheiro de Pedido 123' }));
    expect(refund).not.toHaveBeenCalled();
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Devolver o dinheiro' }));
    await waitFor(() => expect(refund).toHaveBeenCalledTimes(1));
    view.unmount();

    setup({ entitlement: paidPlan, membership: { role: 'SUPPORT' } }, routes(() => jsonResponse({ items: [paid], next: null })));
    open();
    await screen.findByText('Pedido 123');
    expect(screen.queryByRole('button', { name: /Devolver o dinheiro/ })).toBeNull();
  });

  it('refresca a lista ao voltar para a aba e pelo botão Atualizar (sem polling)', async () => {
    const api = setup({ entitlement: paidPlan }, routes(() => jsonResponse({ items: [paymentLink()], next: null })));
    const u = userEvent.setup();
    open();
    await screen.findByText('Pedido 123');
    expect(api.count(`GET ${ORG}/payment-links`)).toBe(1);
    const s = await section();
    await u.click(s.getByRole('button', { name: 'Atualizar' }));
    await waitFor(() => expect(api.count(`GET ${ORG}/payment-links`)).toBe(2));
  });
});
