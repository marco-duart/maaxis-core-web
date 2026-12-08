import createClient from 'openapi-fetch';
import { env } from '@/config/env';
import { ApiError, networkError, toApiError } from './errors';
import type { paths } from './schema';

/**
 * Ganchos da sessão do portal, ligados no marco W2 (cliente OIDC). Ficam aqui, e não no cliente OIDC, para a API não
 * depender da biblioteca de login e poder ser testada sozinha.
 */
export interface AuthHooks {
  /** Access token atual (ou `null` sem sessão). */
  getAccessToken: () => Promise<string | null>;
  /** Renova o token (refresh). `null` = não deu: a sessão acabou. */
  renewAccessToken: () => Promise<string | null>;
  /** Chamado quando a sessão não se recupera: o portal limpa o cache e vai para o login. */
  onSessionLost: () => void;
}

export interface ApiClientOptions {
  baseUrl: string;
  /** Troca o `fetch` (testes). */
  fetch?: typeof fetch;
}

const PORTAL_PREFIX = '/api/v1/';
/** Rotas públicas (página de pagamento, convite): nunca levam o token de quem estiver logado no navegador. */
const PUBLIC_PREFIX = '/api/v1/public/';

/** 401 do Core sem sessão válida. Outros 401 (ex.: `INVALID_CREDENTIALS` no login) NÃO são sessão perdida. */
async function isUnauthenticated(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  try {
    const body: unknown = await response.clone().json();
    return typeof body === 'object' && body !== null && (body as { code?: unknown }).code === 'UNAUTHENTICATED';
  } catch {
    return false;
  }
}

/**
 * Cria o cliente tipado da API do Core (tipos gerados do OpenAPI) e o controle de sessão que o acompanha.
 * - Anexa `Authorization: Bearer` nas rotas do portal (`/api/v1/*`) quando há sessão.
 * - `401 UNAUTHENTICATED` → renova o token UMA vez e repete o pedido; se ainda falhar, avisa `onSessionLost`.
 * - Falha de rede vira `ApiError` com código `NETWORK`.
 */
export function createApiClient(options: ApiClientOptions) {
  const baseFetch = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  let hooks: AuthHooks | null = null;

  const send = async (request: Request, init?: RequestInit): Promise<Response> => {
    try {
      return await baseFetch(request, init);
    } catch {
      throw networkError();
    }
  };

  const authedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = input instanceof Request ? input : new Request(input, init);
    const path = new URL(request.url, 'http://local.invalid').pathname;
    const portalCall = path.startsWith(PORTAL_PREFIX) && !path.startsWith(PUBLIC_PREFIX);
    if (!hooks || !portalCall) return send(request, input instanceof Request ? init : undefined);

    const spare = request.clone(); // o corpo é consumido no primeiro envio; o clone permite repetir depois de renovar o token
    const token = await hooks.getAccessToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    const first = await send(request, input instanceof Request ? init : undefined);
    if (!(await isUnauthenticated(first))) return first;

    const renewed = await hooks.renewAccessToken();
    if (!renewed) {
      hooks.onSessionLost();
      return first;
    }
    spare.headers.set('Authorization', `Bearer ${renewed}`);
    const second = await send(spare);
    if (await isUnauthenticated(second)) hooks.onSessionLost();
    return second;
  };

  const client = createClient<paths>({ baseUrl: options.baseUrl, fetch: authedFetch });

  return {
    /** Cliente tipado: `api.GET('/api/v1/me')`, etc. Devolve `{ data, error, response }` sem lançar (use `unwrap`). */
    api: client,
    /** Liga (ou desliga, com `null`) a sessão do portal. */
    configureAuth(next: AuthHooks | null): void {
      hooks = next;
    },
  };
}

/**
 * Resolve o resultado de uma chamada do cliente tipado: devolve `data` ou lança `ApiError` (com `code`, `errors[]` e
 * `retryAfterSeconds` do problem+json). Pensado para `queryFn`/`mutationFn` do TanStack Query.
 */
export async function unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await call;
  if (error !== undefined || !response.ok) throw error instanceof ApiError ? error : toApiError(error, response);
  return data as T;
}

const client = createApiClient({ baseUrl: env.apiUrl });
export const api = client.api;
export const configureAuth = client.configureAuth;
