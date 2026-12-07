import { vi } from 'vitest';

export const jsonResponse = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
export const noContent = (): Response => new Response(null, { status: 204 });
export const problem = (status: number, code: string, extra: Record<string, unknown> = {}): Response =>
  new Response(JSON.stringify({ type: 'about:blank', title: code, status, code, detail: 'detalhe do Core', requestId: 'req-1', ...extra }), { status, headers: { 'content-type': 'application/problem+json' } });

export interface RecordedCall {
  route: string;
  body: unknown;
}

/**
 * Troca o `fetch` global por rotas de mentira. A chave é `"MÉTODO /caminho"` (sem domínio nem query); o valor devolve a
 * resposta. Rota não prevista falha o teste na hora, em vez de passar calada.
 */
export function mockApi(routes: Record<string, (body: unknown) => Response | Promise<Response>>) {
  const calls: RecordedCall[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = input instanceof Request ? input : new Request(input, init);
      const route = `${request.method} ${new URL(request.url).pathname}`;
      const text = request.method === 'GET' ? '' : await request.text();
      const body: unknown = text === '' ? undefined : JSON.parse(text);
      calls.push({ route, body });
      const handler = routes[route];
      if (!handler) throw new Error(`Rota sem mock no teste: ${route}`);
      return handler(body);
    }),
  );
  return { calls, count: (route: string) => calls.filter((c) => c.route === route).length };
}
