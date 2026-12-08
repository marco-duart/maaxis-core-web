import type { components } from './schema';

/** Códigos que o Core devolve (tipados a partir do OpenAPI) e os que nascem aqui, no navegador. */
export type ProblemCode = components['schemas']['Problem']['code'];
export type ClientErrorCode = ProblemCode | 'NETWORK' | 'HTTP_ERROR';

export interface FieldIssue {
  path: string;
  message: string;
}

/** Erro normalizado da API (`application/problem+json`). A mensagem em português para a tela vem de `friendlyMessage` (messages.ts). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ClientErrorCode;
  readonly errors: FieldIssue[];
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;
  readonly extra: Record<string, unknown>;

  constructor(init: { status: number; code: ClientErrorCode; message: string; errors?: FieldIssue[]; requestId?: string; retryAfterSeconds?: number; extra?: Record<string, unknown> }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.errors = init.errors ?? [];
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.extra = init.extra ?? {};
  }

  /** Mensagem de campo por caminho (`errors[].path`), para mostrar embaixo de cada input. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const issue of this.errors) if (!(issue.path in out)) out[issue.path] = issue.message;
    return out;
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Converte o corpo de erro (já lido como JSON ou texto) e a resposta em `ApiError`. Corpo que não é problem+json vira `HTTP_ERROR`. */
export function toApiError(body: unknown, response: { status: number; headers?: Headers }): ApiError {
  const headerSeconds = Number(response.headers?.get('Retry-After'));
  if (isRecord(body) && typeof body['code'] === 'string') {
    const { code, detail, errors, requestId, retryAfterSeconds, status: _status, title: _title, type: _type, ...extra } = body;
    void _status;
    void _title;
    void _type;
    const issues: FieldIssue[] = Array.isArray(errors)
      ? errors.filter(isRecord).flatMap((e) => (typeof e['path'] === 'string' && typeof e['message'] === 'string' ? [{ path: e['path'], message: e['message'] }] : []))
      : [];
    return new ApiError({
      status: response.status,
      code: code as ClientErrorCode,
      message: typeof detail === 'string' ? detail : 'Erro inesperado.',
      errors: issues,
      requestId: typeof requestId === 'string' ? requestId : undefined,
      retryAfterSeconds: typeof retryAfterSeconds === 'number' ? retryAfterSeconds : Number.isFinite(headerSeconds) && headerSeconds > 0 ? headerSeconds : undefined,
      extra,
    });
  }
  return new ApiError({ status: response.status, code: 'HTTP_ERROR', message: `Erro ${response.status}.`, ...(Number.isFinite(headerSeconds) && headerSeconds > 0 ? { retryAfterSeconds: headerSeconds } : {}) });
}

export const networkError = (): ApiError => new ApiError({ status: 0, code: 'NETWORK', message: 'Sem conexão com o servidor.' });
