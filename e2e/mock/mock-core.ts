import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { MOCK_CORE_PORT, MOCK_ORG_ID, MOCK_TOKEN } from './env.ts';

// Core de mentira para os E2E da F5. Guarda tudo na memória e nunca vê credencial real: o `PUT /payments` só confere o
// formato e ecoa o estado. O teste muda o cenário por `POST /__mock/scenario`.

type Json = Record<string, unknown>;
const NOW = '2026-12-08T12:00:00.000Z';
const ME = { id: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0001', name: 'Ana Souza', email: 'ana@exemplo.com', emailVerified: true, phone: null, avatarUrl: null, status: 'ACTIVE', platformRole: 'NONE', createdAt: NOW, updatedAt: NOW, version: 1 };

const features = (links: boolean) => ({
  'org.max_members': 3, 'catalog.max_categories': 15, 'catalog.max_products': 30, 'catalog.stock': false, 'dita.ai_mode': 'byok', 'dita.agent': false, 'dita.max_messages_month': 500, 'dita.max_staff': 1,
  'dita.reminders': false, 'dita.collections': false, 'dita.recurring_charges': false, 'dita.contracts': false, 'dita.payments': links, 'mostra-ai.max_locations': 10, 'mostra-ai.max_tables': 2,
  'mostra-ai.comanda': false, 'mostra-ai.appointments': true, 'mostra-ai.payments': links, 'payments.links': links, 'profyla.max_open_processes': 1, 'profyla.talent_pool': false, 'profyla.export': false,
  'support.maaxis_access': false, 'support.priority': false,
});

interface Scenario {
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'SUPPORT';
  plan: 'free' | 'paid';
  payments: 'NOT_CONFIGURED' | 'PENDING' | 'ACTIVE' | 'ERROR';
  publicStatus: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELED' | 'REFUNDED';
  publicPending: 'none' | 'pix' | 'boleto';
  /** Depois de gerar, o pagamento "cai" quando o teste chama `/__mock/pay-now`. */
  txCount: number;
}
const initial = (): Scenario => ({ role: 'OWNER', plan: 'paid', payments: 'NOT_CONFIGURED', publicStatus: 'ACTIVE', publicPending: 'none', txCount: 3 });
let sc = initial();
let links: Json[] = [];
const seen: string[] = []; // caminhos chamados (sem corpo, sem credencial): o teste confere que nada inesperado foi pedido

const orgState = () => ({
  status: sc.payments, provider: sc.payments === 'NOT_CONFIGURED' ? null : 'MERCADO_PAGO', methods: sc.payments === 'ACTIVE' ? ['PIX', 'BOLETO'] : [], axisTenantId: sc.payments === 'ACTIVE' ? 'tenant-mock' : null,
  lastError: sc.payments === 'ERROR' ? 'As chaves foram recusadas.' : null, lastValidatedAt: sc.payments === 'ACTIVE' ? NOW : null, pending: sc.plan === 'free' ? ['ENTITLEMENT'] : [], canConnect: sc.plan === 'paid', webhook: null, version: 1, updatedAt: NOW,
});

const orgItem = () => ({
  organization: {
    id: MOCK_ORG_ID, name: 'Pastelaria do Zé', legalName: null, documentType: null, document: null, whatsapp: '+5562999991234', email: null, description: null, address: null, logoUrl: null, logoPublicId: null,
    brand: { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' }, status: 'ACTIVE', supportAccessAllowed: false, apps: [{ app: 'dita', status: 'ACTIVE', activatedAt: NOW }],
    payments: { status: sc.payments, axisTenantId: sc.payments === 'ACTIVE' ? 'tenant-mock' : null, methods: sc.payments === 'ACTIVE' ? ['PIX', 'BOLETO'] : [] }, createdAt: NOW, updatedAt: NOW, version: 3,
  },
  membership: { id: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0101', orgId: MOCK_ORG_ID, userId: ME.id, role: sc.role, appRoles: {}, status: 'ACTIVE', expiresAt: null, user: { id: ME.id, name: ME.name, email: ME.email, avatarUrl: null, status: 'ACTIVE', version: 1 }, createdAt: NOW, updatedAt: NOW, version: 1 },
  entitlement: { orgId: MOCK_ORG_ID, planKey: sc.plan === 'paid' ? 'suporte-axis' : 'gratuito', effectivePlan: sc.plan === 'paid' ? 'suporte-axis' : 'gratuito', validUntil: null, features: features(sc.plan === 'paid'), updatedAt: NOW, version: 1 },
  orgTermsAccepted: true,
});

const tx = (i: number) => ({ id: `0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f1${String(i).padStart(3, '0')}`, origin: i % 2 ? 'dita' : 'link', linkId: null, method: i % 2 ? 'BOLETO' : 'PIX', status: i === 0 ? 'PAID' : 'PENDING', amountCents: 1000 * (i + 1), refundedAmountCents: 0, description: `Pedido ${i + 1}`, createdAt: NOW, paidAt: i === 0 ? NOW : null });

const publicData = () => ({
  org: { name: 'Pastelaria do Zé', logoUrl: null }, description: 'Pedido 123', amountCents: 4990, methods: ['PIX', 'BOLETO'], status: sc.publicStatus, expiresAt: '2099-12-15T12:00:00.000Z',
  ...(sc.publicPending === 'pix' ? { pending: { method: 'PIX', expiresAt: '2099-12-15T12:00:00.000Z', pix: { qrCode: '00020126-copia-e-cola-de-mentira' } } } : {}),
  ...(sc.publicPending === 'boleto' ? { pending: { method: 'BOLETO', expiresAt: null, boleto: { digitableLine: '11111.22222 33333.444444 55555.666666 7 88880000004990', barcode: '11112222333344445555666677778888', pdfUrl: 'https://exemplo.test/boleto.pdf', dueDate: '2026-12-11' } } } : {}),
});

const send = (res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
  res.writeHead(status, { 'content-type': status >= 400 ? 'application/problem+json' : 'application/json', ...headers });
  res.end(body === undefined ? undefined : JSON.stringify(body));
};
const problem = (res: ServerResponse, status: number, code: string, extra: Json = {}, headers: Record<string, string> = {}) =>
  send(res, status, { type: 'about:blank', title: code, status, code, detail: 'detalhe do mock', requestId: 'mock-1', ...extra }, headers);

async function readBody(req: IncomingMessage): Promise<Json> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as Json) : {};
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://mock');
  const path = url.pathname;
  const key = `${req.method} ${path}`;
  const org = `/api/v1/orgs/${MOCK_ORG_ID}`;
  if (path.startsWith('/__mock/')) {
    if (path === '/__mock/health') return send(res, 200, { ok: true });
    if (path === '/__mock/scenario') {
      sc = { ...initial(), ...(await readBody(req)) } as Scenario;
      links = [];
      seen.length = 0;
      return send(res, 200, sc);
    }
    if (path === '/__mock/seen') return send(res, 200, seen);
    if (path === '/__mock/pay-now') {
      sc.publicStatus = 'PAID';
      return send(res, 200, {});
    }
    return send(res, 404, {});
  }
  seen.push(key);
  const body = req.method === 'GET' ? {} : await readBody(req);

  if (key === 'GET /api/v1/me') return send(res, 200, ME);
  if (key === 'GET /api/v1/me/orgs') return send(res, 200, { items: [orgItem()] });
  if (key === 'GET /api/v1/legal/active') return send(res, 200, { items: [] });

  if (path.startsWith(org) && sc.role === 'MEMBER' && /payment/.test(path)) return problem(res, 403, 'FORBIDDEN');
  if (key === `GET ${org}/payments`) return send(res, 200, orgState());
  if (key === `PUT ${org}/payments`) {
    const ok = typeof body['accessToken'] === 'string' && /^(APP_USR|TEST)-/.test(body['accessToken']) && typeof body['publicKey'] === 'string' && /^(APP_USR|TEST)-/.test(body['publicKey']);
    if (!ok) return problem(res, 422, 'VALIDATION_ERROR', { detail: 'O Mercado Pago não aceitou essas chaves. Confira e tente de novo.' });
    sc.payments = 'ACTIVE';
    return send(res, 200, orgState());
  }
  if (key === `DELETE ${org}/payments`) {
    sc.payments = 'NOT_CONFIGURED';
    links = links.map((l) => (l['status'] === 'ACTIVE' ? { ...l, status: 'CANCELED' } : l));
    return send(res, 200, orgState());
  }
  if (key === `GET ${org}/payments/transactions`) {
    const cursor = url.searchParams.get('cursor');
    const from = Number(cursor ?? 0);
    const items = Array.from({ length: Math.min(2, Math.max(0, sc.txCount - from)) }, (_, i) => tx(from + i));
    const next = from + 2 < sc.txCount ? String(from + 2) : null;
    return send(res, 200, { items, next, totals: cursor ? null : { receivedCents: 1000, pendingCents: 5000, refundedCents: 0, complete: true, count: sc.txCount }, period: { from: NOW, to: NOW } });
  }
  if (key === `GET ${org}/payment-links`) return send(res, 200, { items: links, next: null });
  if (key === `POST ${org}/payment-links`) {
    if (sc.payments !== 'ACTIVE') return problem(res, 409, 'PAYMENTS_NOT_ACTIVE');
    const id = `0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f2${String(links.length).padStart(3, '0')}`;
    const link = { id, orgId: MOCK_ORG_ID, url: `http://localhost:5380/pagar/${MOCK_TOKEN}`, description: body['description'], amountCents: body['amountCents'], methods: body['methods'] ?? ['PIX', 'BOLETO'], status: 'ACTIVE', expiresAt: '2099-12-15T12:00:00.000Z', paidAt: null, refundPending: false, createdVia: 'portal', createdBy: ME.id, createdAt: NOW, version: 1 };
    links = [link, ...links];
    return send(res, 201, link);
  }
  const act = /^\/api\/v1\/orgs\/[^/]+\/payment-links\/([^/]+)\/(cancel|refund)$/.exec(path);
  if (act && req.method === 'POST') {
    const found = links.find((l) => l['id'] === act[1]);
    if (!found) return problem(res, 404, 'NOT_FOUND');
    found['status'] = act[2] === 'cancel' ? 'CANCELED' : 'PAID';
    if (act[2] === 'refund') found['refundPending'] = true;
    return send(res, 200, found);
  }

  if (path === `/api/v1/public/payment-links/${MOCK_TOKEN}` && req.method === 'GET') return send(res, 200, publicData());
  if (path.startsWith('/api/v1/public/payment-links/') && !path.endsWith('/pay') && req.method === 'GET') return problem(res, 404, 'NOT_FOUND');
  if (path === `/api/v1/public/payment-links/${MOCK_TOKEN}/pay` && req.method === 'POST') {
    const payer = (body['payer'] ?? {}) as Json;
    const doc = (payer['document'] ?? {}) as Json;
    if (doc['number'] === '00000000000') return problem(res, 422, 'VALIDATION_ERROR', { errors: [{ path: 'payer.document.number', message: 'rejeitado' }] });
    if (body['method'] === 'BOLETO' && !payer['address']) return problem(res, 422, 'VALIDATION_ERROR', { errors: [{ path: 'payer.address', message: 'obrigatório' }] });
    sc.publicPending = body['method'] === 'BOLETO' ? 'boleto' : 'pix';
    return send(res, 200, { status: 'PENDING', pending: publicData().pending });
  }
  return problem(res, 404, 'NOT_FOUND');
}

createServer((req, res) => {
  handle(req, res).catch(() => send(res, 500, { code: 'INTERNAL' }));
}).listen(MOCK_CORE_PORT, () => process.stdout.write(`core de mentira na porta ${MOCK_CORE_PORT}\n`));
