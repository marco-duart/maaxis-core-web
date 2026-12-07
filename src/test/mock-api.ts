import { vi } from 'vitest';

export const jsonResponse = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
export const noContent = (): Response => new Response(null, { status: 204 });
export const problem = (status: number, code: string, extra: Record<string, unknown> = {}): Response =>
  new Response(JSON.stringify({ type: 'about:blank', title: code, status, code, detail: 'detalhe do Core', requestId: 'req-1', ...extra }), { status, headers: { 'content-type': 'application/problem+json' } });

export interface RecordedCall {
  route: string;
  body: unknown;
  headers: Headers;
}

const CORE_ORIGIN = 'http://core.test'; // VITE_CORE_API_URL no vitest.config.ts

/**
 * Troca o `fetch` global por rotas de mentira. A chave é `"MÉTODO /caminho"` para o Core (sem domínio nem query) e
 * `"MÉTODO https://dominio/caminho"` para endereços de fora (ViaCEP…). O valor devolve a resposta. Rota não prevista
 * falha o teste na hora, em vez de passar calada.
 */
export function mockApi(routes: Record<string, (body: unknown) => Response | Promise<Response>>) {
  const calls: RecordedCall[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(input, init);
      const url = new URL(request.url);
      const route = url.origin === CORE_ORIGIN ? `${request.method} ${url.pathname}` : `${request.method} ${url.origin}${url.pathname}`;
      const text = request.method === 'GET' ? '' : await request.text();
      const body: unknown = text === '' ? undefined : JSON.parse(text);
      calls.push({ route, body, headers: request.headers });
      const handler = routes[route];
      if (!handler) throw new Error(`Rota sem mock no teste: ${route}`);
      return handler(body);
    }),
  );
  return {
    calls,
    count: (route: string) => calls.filter((c) => c.route === route).length,
    last: (route: string) => calls.filter((c) => c.route === route).at(-1),
  };
}
