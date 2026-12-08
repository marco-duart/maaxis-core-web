import { expect, type BrowserContext, type Page } from '@playwright/test';
import { MOCK_CLIENT_ID, MOCK_CORE_URL, MOCK_WEB_URL } from './env';

type Scenario = Partial<{
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'SUPPORT';
  plan: 'free' | 'paid';
  payments: 'NOT_CONFIGURED' | 'PENDING' | 'ACTIVE' | 'ERROR';
  publicStatus: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELED' | 'REFUNDED';
  publicPending: 'none' | 'pix' | 'boleto';
  txCount: number;
}>;

/** Troca o cenário do Core de mentira (e zera a lista de links). */
export async function setScenario(scenario: Scenario): Promise<void> {
  const response = await fetch(`${MOCK_CORE_URL}/__mock/scenario`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(scenario) });
  if (!response.ok) throw new Error(`cenário recusado: ${response.status}`);
}
export async function payNow(): Promise<void> {
  await fetch(`${MOCK_CORE_URL}/__mock/pay-now`, { method: 'POST' });
}
export async function seen(): Promise<string[]> {
  return (await (await fetch(`${MOCK_CORE_URL}/__mock/seen`)).json()) as string[];
}

/**
 * Entra "de mentira": grava no localStorage uma sessão do oidc-client-ts ainda válida, com tokens que só existem aqui
 * (o Core de mentira não confere token). Assim o portal abre sem passar pela tela de login do Core.
 */
export async function signIn(context: BrowserContext): Promise<void> {
  const authority = `${MOCK_CORE_URL}/oidc`;
  const user = {
    id_token: 'mock-id', session_state: null, access_token: 'mock-access', refresh_token: 'mock-refresh', token_type: 'Bearer', scope: 'openid profile email offline_access',
    profile: { sub: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0001', iss: authority, aud: MOCK_CLIENT_ID, exp: 4_102_444_800, iat: 1_700_000_000 }, expires_at: 4_102_444_800,
  };
  await context.addInitScript(([key, value]) => window.localStorage.setItem(key as string, value as string), [`oidc.user:${authority}:${MOCK_CLIENT_ID}`, JSON.stringify(user)]);
}

/** Sem rolagem lateral e toda área de toque com 44 px ou mais (mesmo critério do w3-360px do repo). */
export async function checkMobile(page: Page, name: string): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${name}: rolagem lateral de ${overflow}px`).toBeLessThanOrEqual(0);
  const small = await page.evaluate(() => {
    const selector = 'button, a[target=_blank], nav a, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea, summary';
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== 'hidden' && el.closest('[hidden], [aria-hidden=true]') === null;
      })
      .filter((el) => Math.round(el.getBoundingClientRect().height) < 44)
      .map((el) => `${el.tagName.toLowerCase()}[${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}] ${Math.round(el.getBoundingClientRect().height)}px`);
  });
  expect(small, `${name}: áreas de toque menores que 44 px`).toEqual([]);
}

export const WEB = MOCK_WEB_URL;
