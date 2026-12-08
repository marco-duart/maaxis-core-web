import { describe, expect, it } from 'vitest';
import { ApiError, networkError, toApiError } from './errors';
import { friendlyMessage } from './messages';

const problem = (extra: Record<string, unknown>) => ({ type: 'about:blank', title: 'X', status: 422, code: 'VALIDATION_ERROR', detail: 'Dados inválidos.', requestId: 'req-1', ...extra });

describe('toApiError', () => {
  it('lê o problem+json do Core, com erros de campo e id da requisição', () => {
    const err = toApiError(problem({ errors: [{ path: 'email', message: 'Confira o e-mail.' }, { path: 'email', message: 'outro' }, { path: 'name', message: 'Muito curto.' }] }), { status: 422 });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.status).toBe(422);
    expect(err.requestId).toBe('req-1');
    expect(err.fieldErrors()).toEqual({ email: 'Confira o e-mail.', name: 'Muito curto.' });
  });

  it('guarda retryAfterSeconds e os campos extras do código (ex.: PLAN_LIMIT)', () => {
    const rate = toApiError(problem({ code: 'RATE_LIMITED', status: 429, retryAfterSeconds: 900 }), { status: 429 });
    expect(rate.retryAfterSeconds).toBe(900);
    const limit = toApiError(problem({ code: 'PLAN_LIMIT', status: 403, feature: 'org.max_members', limit: 3, current: 3 }), { status: 403 });
    expect(limit.extra).toMatchObject({ feature: 'org.max_members', limit: 3, current: 3 });
  });

  it('ignora entradas de errors[] malformadas', () => {
    const err = toApiError(problem({ errors: [null, 'x', { path: 1 }, { path: 'ok', message: 'Bom.' }] }), { status: 422 });
    expect(err.errors).toEqual([{ path: 'ok', message: 'Bom.' }]);
  });

  it('corpo que não é problem+json (texto do proxy, HTML) vira HTTP_ERROR', () => {
    expect(toApiError('Bad Gateway', { status: 502 })).toMatchObject({ code: 'HTTP_ERROR', status: 502 });
    expect(toApiError(undefined, { status: 500 })).toMatchObject({ code: 'HTTP_ERROR', status: 500 });
  });
});

describe('friendlyMessage', () => {
  it('traduz o código para o texto da tela, sem termos técnicos', () => {
    expect(friendlyMessage(toApiError(problem({ code: 'INVALID_CREDENTIALS', status: 401 }), { status: 401 }))).toBe('E-mail ou senha não conferem.');
    expect(friendlyMessage(networkError())).toBe('Sem conexão com a internet. Confira e tente de novo.');
  });

  it('a tela pode trocar o texto de um código (overrides)', () => {
    const err = toApiError(problem({ code: 'EMAIL_TAKEN', status: 409 }), { status: 409 });
    expect(friendlyMessage(err, { EMAIL_TAKEN: 'Já existe uma conta com esse e-mail. Quer entrar?' })).toBe('Já existe uma conta com esse e-mail. Quer entrar?');
  });

  it('RATE_LIMITED mostra os minutos de espera (arredondados para cima)', () => {
    const mk = (s: number) => toApiError(problem({ code: 'RATE_LIMITED', status: 429, retryAfterSeconds: s }), { status: 429 });
    expect(friendlyMessage(mk(900))).toBe('Muitas tentativas. Espere 15 minutos e tente de novo.');
    expect(friendlyMessage(mk(30))).toBe('Muitas tentativas. Espere 1 minuto e tente de novo.');
    expect(friendlyMessage(mk(61))).toBe('Muitas tentativas. Espere 2 minutos e tente de novo.');
  });

  it('erro que não é ApiError vira a mensagem genérica', () => {
    expect(friendlyMessage(new Error('boom'))).toBe('Algo deu errado. Tente de novo em instantes.');
  });

  it('nenhuma mensagem fala em token, OIDC, organização ou tenant', () => {
    const codes = ['VALIDATION_ERROR', 'UNAUTHENTICATED', 'INVALID_CREDENTIALS', 'FORBIDDEN', 'PLAN_LIMIT', 'NOT_FOUND', 'VERSION_CONFLICT', 'EMAIL_TAKEN', 'ORG_DOCUMENT_TAKEN', 'NOT_A_MEMBER', 'EMAIL_NOT_VERIFIED', 'ALREADY_MEMBER', 'LAST_OWNER', 'OWNER_MUST_TRANSFER', 'APP_NOT_ACTIVE', 'ORG_SUSPENDED', 'INVALID_TOKEN', 'INTERACTION_EXPIRED', 'RATE_LIMITED', 'SERVICE_UNAVAILABLE', 'INTERNAL', 'NETWORK', 'HTTP_ERROR', 'IDEMPOTENCY_CONFLICT', 'STOCK_NOT_TRACKED', 'PAYMENTS_NOT_ACTIVE', 'PAYMENTS_IN_PROGRESS', 'INVALID_STATE'] as const;
    for (const code of codes) {
      const text = friendlyMessage(new ApiError({ status: 400, code, message: 'x' }));
      expect(text, code).not.toMatch(/token|oidc|organiza[cç][aã]o|tenant|gateway/i);
      expect(text.length, code).toBeGreaterThan(10);
    }
  });
});
