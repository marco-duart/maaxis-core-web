import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { CORE_URL, WEB_DIR, WEB_URL } from './env';

/** Cliente de teste do Rasttro (config/clients.dev.json do Core): a "volta ao app" cai neste endereço, que ninguém serve no E2E. */
export const RASTTRO = { clientId: 'rasttro-web', redirectUri: 'http://localhost:5176/auth/callback', brandColor: '#F59E0B', displayName: 'Rasttro' };

const b64url = (b: Buffer): string => b.toString('base64url');

export interface Authorization {
  state: string;
  verifier: string;
}

/** Para cada página, o endereço da volta ao app (o último pedido). */
const callbacks = new WeakMap<Page, Promise<URL>>();

/**
 * Abre o login do jeito que um app abre: `/oidc/auth` com PKCE S256 (sem `prompt`). O Core guarda a interação e
 * redireciona para a tela de login, no endereço do SPA. A volta ao app (`RASTTRO.redirectUri`) não é servida por ninguém:
 * o navegador pede o endereço (com `code` e `state`) e a conexão é recusada. O teste só observa esse pedido.
 * (O Playwright não consegue interceptar o destino de um redirecionamento de navegação; observar o pedido basta.)
 */
export async function authorize(page: Page, extra: Record<string, string> = {}): Promise<Authorization> {
  const verifier = b64url(randomBytes(32));
  const state = b64url(randomBytes(12));
  callbacks.set(
    page,
    new Promise<URL>((resolve) => {
      page.on('request', (request) => {
        if (request.url().startsWith(RASTTRO.redirectUri)) resolve(new URL(request.url()));
      });
    }),
  );
  const query = new URLSearchParams({
    client_id: RASTTRO.clientId,
    redirect_uri: RASTTRO.redirectUri,
    response_type: 'code',
    scope: 'openid profile email offline_access',
    state,
    nonce: b64url(randomBytes(8)),
    code_challenge: b64url(createHash('sha256').update(verifier).digest()),
    code_challenge_method: 'S256',
    ...extra,
  });
  await page.goto(`${CORE_URL}/oidc/auth?${query}`);
  await expect(page).toHaveURL(new RegExp(`^${WEB_URL.replace(/[.]/g, '\\.')}/interaction/[^/?#]+$`));
  return { state, verifier };
}

/** Espera a volta ao app (iniciada por `authorize`) e devolve os parâmetros do endereço: `code`, `state`, `iss` ou `error`. */
export async function expectCallback(page: Page): Promise<URLSearchParams> {
  const pending = callbacks.get(page);
  if (!pending) throw new Error('Chame authorize(page) antes de expectCallback(page).');
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('A volta ao app não aconteceu em 15 s.')), 15_000));
  const callback = await Promise.race([pending, timeout]);
  // a navegação para o app termina em erro de conexão (ninguém serve a porta): espera assentar antes de o teste seguir
  await expect.poll(() => page.url(), { message: 'a página deveria terminar na volta ao app' }).toMatch(/^chrome-error:/);
  return callback.searchParams;
}

const LOG = join(WEB_DIR, '.e2e', 'core.log');

/** Posição atual do log do Core: só e-mails escritos depois dela contam (cada teste tem o seu). */
export const mailMark = (): number => statSync(LOG).size;

/**
 * Procura, no log do Core (transporte de e-mail "console"), o link `/<caminho>?token=…` enviado depois de `since`.
 * O Core monta o link com a URL pública dele (porta do Core); no navegador o SPA mora em outro endereço, então só a origem é trocada.
 */
export function mailLink(path: 'verificar-email' | 'redefinir-senha', since: number): string | null {
  const text = readFileSync(LOG, 'utf8').slice(since);
  const found = [...text.matchAll(new RegExp(`https?:\\\\?/\\\\?/[^\\s"\\\\]+?/${path}\\?token=([\\w-]+)`, 'g'))].at(-1);
  if (!found) return null;
  const url = new URL(found[0].replaceAll('\\/', '/'));
  return `${WEB_URL}${url.pathname}${url.search}`;
}

/** Conta nova a cada execução (o banco do E2E é recriado, mas o e-mail único evita atrito entre testes). */
export function newPerson() {
  const stamp = Date.now().toString(36);
  return { name: 'Ana Souza', email: `ana.${stamp}@exemplo.com`, password: 'uma senha boa 2026', phone: '(62) 99999-1234' };
}
