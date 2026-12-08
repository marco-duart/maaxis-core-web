import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';
import lighthouse from 'lighthouse';
import { MOCK_ORG_ID, MOCK_TOKEN, MOCK_WEB_URL } from './env';
import { setScenario, signIn } from './helpers';

// F5: Lighthouse de acessibilidade (meta ≥ 95, como no resto do portal) nas telas novas, nos dois temas, em celular de 360 px.
// Porta de depuração própria (9334; o Lighthouse do Core real usa 9333).
test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

const CDP_PORT = Number(process.env['E2E_MOCK_CDP_PORT'] ?? 9334);
const PROFILE = join(process.cwd(), '.e2e', 'lighthouse-mock-profile');
const MIN = 0.95;

let context: BrowserContext;
let page: Page;

test.beforeAll(async () => {
  rmSync(PROFILE, { recursive: true, force: true });
  mkdirSync(PROFILE, { recursive: true });
  context = await chromium.launchPersistentContext(PROFILE, { locale: 'pt-BR', viewport: { width: 360, height: 740 }, args: [`--remote-debugging-port=${CDP_PORT}`] });
  await signIn(context);
  page = context.pages()[0] ?? (await context.newPage());
});
test.afterAll(async () => {
  await context.close();
});

async function expectScore(name: string, url: string) {
  const run = await lighthouse(url, {
    port: CDP_PORT, output: 'json', logLevel: 'error', onlyCategories: ['accessibility'], disableStorageReset: true, formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 360, height: 740, deviceScaleFactor: 2, disabled: false },
  });
  if (!run) throw new Error(`O Lighthouse não devolveu resultado para ${name}.`);
  const failed = Object.values(run.lhr.audits).filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary').map((a) => `${a.id}: ${a.title}`);
  const nodes = Object.values(run.lhr.audits).filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary').flatMap((a) => ((a.details as { items?: Array<{ node?: { snippet?: string; explanation?: string } }> } | undefined)?.items ?? []).map((i) => `${a.id} → ${i.node?.snippet ?? ''}`));
  if (nodes.length) process.stdout.write(`       ${nodes.join('\n       ')}\n`);
  const score = run.lhr.categories['accessibility']?.score ?? 0;
  process.stdout.write(`     Lighthouse acessibilidade ${Math.round(score * 100)}: ${name}${failed.length ? ` [falhou: ${failed.join(' | ')}]` : ''}\n`);
  expect(new URL(run.lhr.finalDisplayedUrl).pathname, `${name}: terminou em ${run.lhr.finalDisplayedUrl}`).toBe(new URL(url).pathname);
  expect(score, `${name}: ${failed.join(' | ') || 'sem falhas'}`).toBeGreaterThanOrEqual(MIN);
}

const setTheme = async (theme: 'dark' | 'light') => {
  await page.goto(`${MOCK_WEB_URL}/entrar`);
  await page.evaluate((t) => localStorage.setItem('conta:theme', t), theme);
};

for (const theme of ['dark', 'light'] as const) {
  test.describe(`tema ${theme === 'dark' ? 'escuro' : 'claro'}`, () => {
    test.beforeAll(async () => setTheme(theme));

    test('página de pagamento: formulário Pix, boleto, Pix gerado, boleto gerado, pago e não encontrado', async () => {
      const url = `${MOCK_WEB_URL}/pagar/${MOCK_TOKEN}`;
      await setScenario({ publicStatus: 'ACTIVE' });
      await expectScore(`pagar: formulário (${theme})`, url);
      await setScenario({ publicStatus: 'ACTIVE', publicPending: 'pix' });
      await expectScore(`pagar: Pix (${theme})`, url);
      await setScenario({ publicStatus: 'ACTIVE', publicPending: 'boleto' });
      await expectScore(`pagar: boleto (${theme})`, url);
      await setScenario({ publicStatus: 'PAID' });
      await expectScore(`pagar: pago (${theme})`, url);
      await expectScore(`pagar: não encontrado (${theme})`, `${MOCK_WEB_URL}/pagar/nao-existe`);
    });

    test('recebimentos: sem conexão, conectado com lista de links e sem direito no plano', async () => {
      const url = `${MOCK_WEB_URL}/empresas/${MOCK_ORG_ID}/recebimentos`;
      await setScenario({ payments: 'NOT_CONFIGURED' });
      await expectScore(`recebimentos: sem conexão (${theme})`, url);
      await setScenario({ payments: 'ACTIVE', txCount: 3 });
      await expectScore(`recebimentos: conectado (${theme})`, url);
      await setScenario({ plan: 'free' });
      await expectScore(`recebimentos: Suporte Axis (${theme})`, url);
    });
  });
}
