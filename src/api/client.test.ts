import { describe, expect, it, vi } from 'vitest';
import { createApiClient, unwrap, type AuthHooks } from './client';
import { ApiError } from './errors';

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': status >= 400 ? 'application/problem+json' : 'application/json', ...headers } });
const problem = (status: number, code: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) => json(status, { type: 'about:blank', title: code, status, code, detail: 'detalhe', requestId: 'r1', ...extra }, headers);

const me = { id: 'u1', name: 'Maria', email: 'maria@exemplo.com', emailVerified: true, phone: null, avatarUrl: null, status: 'ACTIVE', platformRole: 'NONE', createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', version: 1 };

function setup(handler: (req: Request) => Response | Promise<Response>) {
  const calls: Request[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(input, init);
    calls.push(req.clone());
    return handler(req);
  });
  const client = createApiClient({ baseUrl: 'http://core.test', fetch: fetchMock as unknown as typeof fetch });
  return { ...client, calls, fetchMock };
}

const hooks = (over: Partial<AuthHooks> = {}): AuthHooks => ({ getAccessToken: async () => 'tok-1', renewAccessToken: async () => 'tok-2', onSessionLost: vi.fn(), ...over });

describe('cliente da API', () => {
  it('lê dados tipados e manda o Bearer só nas rotas do portal', async () => {
    const { api, configureAuth, calls } = setup(() => json(200, me));
    configureAuth(hooks());
    const user = await unwrap(api.GET('/api/v1/me'));
    expect(user.name).toBe('Maria');
    expect(calls[0]?.headers.get('authorization')).toBe('Bearer tok-1');
  });

  it('não manda Authorization nas telas de login (/interaction)', async () => {
    const { api, configureAuth, calls } = setup(() => json(200, { client: { id: 'dita-web', displayName: 'Dita', logoUrl: null, brandColor: '#25D366' }, prompt: 'login', screenHint: 'login', loginHint: null, uiLocales: null }));
    configureAuth(hooks());
    await unwrap(api.GET('/interaction/{uid}/api/details', { params: { path: { uid: 'abc' } } }));
    expect(calls[0]?.headers.get('authorization')).toBeNull();
  });

  it('401 UNAUTHENTICATED: renova o token uma vez e repete o pedido (inclusive o corpo)', async () => {
    let n = 0;
    const { api, configureAuth, calls } = setup(() => (++n === 1 ? problem(401, 'UNAUTHENTICATED') : json(200, me)));
    const h = hooks();
    configureAuth(h);
    const user = await unwrap(api.PATCH('/api/v1/me', { body: { name: 'Maria' } }));
    expect(user.id).toBe('u1');
    expect(calls).toHaveLength(2);
    expect(calls[1]?.headers.get('authorization')).toBe('Bearer tok-2');
    expect(await calls[1]?.text()).toBe(JSON.stringify({ name: 'Maria' }));
    expect(h.onSessionLost).not.toHaveBeenCalled();
  });

  it('não consegue renovar: avisa a sessão perdida e entrega o erro', async () => {
    const { api, configureAuth } = setup(() => problem(401, 'UNAUTHENTICATED'));
    const h = hooks({ renewAccessToken: async () => null });
    configureAuth(h);
    await expect(unwrap(api.GET('/api/v1/me'))).rejects.toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
    expect(h.onSessionLost).toHaveBeenCalledTimes(1);
  });

  it('renovou mas o Core ainda recusa: avisa a sessão perdida sem repetir de novo', async () => {
    const { api, configureAuth, calls } = setup(() => problem(401, 'UNAUTHENTICATED'));
    const h = hooks();
    configureAuth(h);
    await expect(unwrap(api.GET('/api/v1/me'))).rejects.toBeInstanceOf(ApiError);
    expect(calls).toHaveLength(2);
    expect(h.onSessionLost).toHaveBeenCalledTimes(1);
  });

  it('401 INVALID_CREDENTIALS (login errado) NÃO é sessão perdida e não renova', async () => {
    const { api, configureAuth, calls } = setup(() => problem(401, 'INVALID_CREDENTIALS'));
    const h = hooks();
    configureAuth(h);
    await expect(unwrap(api.POST('/interaction/{uid}/api/login', { params: { path: { uid: 'abc' } }, body: { email: 'a@b.co', password: 'x' } }))).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(calls).toHaveLength(1);
    expect(h.onSessionLost).not.toHaveBeenCalled();
  });

  it('erro de validação chega com os campos', async () => {
    const { api } = setup(() => problem(422, 'VALIDATION_ERROR', { errors: [{ path: 'email', message: 'Confira o e-mail.' }] }));
    const err = await unwrap(api.POST('/api/v1/account/forgot-password', { body: { email: 'x' } })).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).fieldErrors()).toEqual({ email: 'Confira o e-mail.' });
  });

  it('rotas públicas (/api/v1/public) nunca levam o Authorization, nem com sessão', async () => {
    const { api, configureAuth, calls } = setup(() => problem(404, 'NOT_FOUND'));
    const getToken = vi.fn(async () => 'tok-1');
    configureAuth(hooks({ getAccessToken: getToken }));
    await unwrap(api.GET('/api/v1/public/payment-links/{token}', { params: { path: { token: 'abc' } } })).catch(() => undefined);
    expect(calls[0]?.headers.get('authorization')).toBeNull();
    expect(getToken).not.toHaveBeenCalled();
  });

  it('429 sem retryAfterSeconds no corpo usa o cabeçalho Retry-After', async () => {
    const { api } = setup(() => problem(429, 'RATE_LIMITED', {}, { 'Retry-After': '120' }));
    await expect(unwrap(api.GET('/api/v1/public/payment-links/{token}', { params: { path: { token: 'abc' } } }))).rejects.toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 120 });
  });

  it('429 traz retryAfterSeconds', async () => {
    const { api } = setup(() => problem(429, 'RATE_LIMITED', { retryAfterSeconds: 900 }));
    await expect(unwrap(api.GET('/api/v1/legal/active'))).rejects.toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 900 });
  });

  it('204 sem corpo não é erro', async () => {
    const { api } = setup(() => new Response(null, { status: 204 }));
    await expect(unwrap(api.POST('/api/v1/account/verify-email', { body: { token: 't' } }))).resolves.toBeUndefined();
  });

  it('falha de rede vira ApiError NETWORK', async () => {
    const { api } = setup(() => {
      throw new TypeError('Failed to fetch');
    });
    await expect(unwrap(api.GET('/api/v1/legal/active'))).rejects.toMatchObject({ code: 'NETWORK', status: 0 });
  });

  it('resposta de erro que não é JSON (proxy fora do ar) vira HTTP_ERROR', async () => {
    const { api } = setup(() => new Response('<html>Bad Gateway</html>', { status: 502, headers: { 'content-type': 'text/html' } }));
    await expect(unwrap(api.GET('/api/v1/legal/active'))).rejects.toMatchObject({ code: 'HTTP_ERROR', status: 502 });
  });

  it('sem sessão configurada, não anexa token nem tenta renovar', async () => {
    const { api, calls } = setup(() => problem(401, 'UNAUTHENTICATED'));
    await expect(unwrap(api.GET('/api/v1/me'))).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.headers.get('authorization')).toBeNull();
  });
});
