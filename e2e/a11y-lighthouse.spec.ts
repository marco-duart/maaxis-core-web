import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';
import lighthouse from 'lighthouse';
import { WEB_DIR, WEB_URL } from './env';
import { authorize, newPerson } from './helpers';

// W3 / §9: Lighthouse de acessibilidade ≥ 95 nas telas de login (e nas do portal), em celular de 360 px.
// O Lighthouse conversa com o Chrome pela porta de depuração; o perfil é persistente para o Lighthouse enxergar a
// sessão do portal (ele abre a própria aba no contexto padrão do navegador e não limpa o armazenamento).
test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

const CDP_PORT = Number(process.env['E2E_CDP_PORT'] ?? 9333);
const PROFILE = join(WEB_DIR, '.e2e', 'lighthouse-profile');
const MIN_LOGIN = 0.95;
const MIN_PORTAL = 0.95;

let context: BrowserContext;
let page: Page;

test.beforeAll(async () => {
  rmSync(PROFILE, { recursive: true, force: true });
  mkdirSync(PROFILE, { recursive: true });
  context = await chromium.launchPersistentContext(PROFILE, { locale: 'pt-BR', viewport: { width: 360, height: 740 }, args: [`--remote-debugging-port=${CDP_PORT}`] });
  page = context.pages()[0] ?? (await context.newPage());
});
test.afterAll(async () => {
  await context.close();
});

interface Result {
  score: number;
  failed: string[];
  finalUrl: string;
  /** Quantas verificações se aplicaram à tela (uma tela ainda carregando teria poucas). */
  applied: number;
}

async function audit(url: string): Promise<Result> {
  const run = await lighthouse(url, {
    port: CDP_PORT,
    output: 'json',
    logLevel: 'error',
    onlyCategories: ['accessibility'],
    disableStorageReset: true,
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 360, height: 740, deviceScaleFactor: 2, disabled: false },
  });
  if (!run) throw new Error(`O Lighthouse não devolveu resultado para ${url}.`);
  const failed = Object.values(run.lhr.audits)
    .filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary')
    .map((a) => `${a.id}: ${a.title}`);
  const applied = Object.values(run.lhr.audits).filter((a) => a.scoreDisplayMode === 'binary').length;
  return { applied, score: run.lhr.categories['accessibility']?.score ?? 0, failed, finalUrl: run.lhr.finalDisplayedUrl };
}

const expectScore = async (name: string, url: string, min: number) => {
  const { score, failed, finalUrl, applied } = await audit(url);
  process.stdout.write(`     Lighthouse acessibilidade ${Math.round(score * 100)} (${applied} verificações): ${name}\n`);
  // o Lighthouse não pode ter sido levado a outra tela (ex.: login do Core, por falta de sessão): mede o que foi pedido
  expect(new URL(finalUrl).pathname, `${name}: o Lighthouse terminou em ${finalUrl}`).toBe(new URL(url).pathname);
  expect(score, `${name} (${url}): ${failed.join(' | ') || 'sem falhas'}`).toBeGreaterThanOrEqual(min);
};

test.describe('telas de login (§9: ≥ 95)', () => {
  test('entrar (interação do Core)', async () => {
    await authorize(page);
    await expectScore('entrar', page.url(), MIN_LOGIN);
  });

  test('criar conta (interação com screen_hint=signup)', async () => {
    await authorize(page, { screen_hint: 'signup' });
    await expectScore('criar conta', page.url(), MIN_LOGIN);
  });

  test('esqueci a senha', async () => {
    await expectScore('esqueci a senha', `${WEB_URL}/esqueci-senha`, MIN_LOGIN);
  });

  test('redefinir senha com link inválido', async () => {
    await expectScore('redefinir senha', `${WEB_URL}/redefinir-senha?token=invalido`, MIN_LOGIN);
  });

  test('verificar e-mail com link inválido', async () => {
    await expectScore('verificar e-mail', `${WEB_URL}/verificar-email?token=invalido`, MIN_LOGIN);
  });

  test('convite inexistente', async () => {
    await expectScore('convite', `${WEB_URL}/convite/${'x'.repeat(43)}`, MIN_LOGIN);
  });

  test('saída (/entrar) e página não encontrada', async () => {
    await expectScore('/entrar', `${WEB_URL}/entrar`, MIN_LOGIN);
    await expectScore('404', `${WEB_URL}/nao-existe`, MIN_LOGIN);
  });
});

let orgBase = '';

test.describe('portal (mesma meta)', () => {
  const person = newPerson();

  test('entra e cadastra uma empresa', async () => {
    await page.goto(`${WEB_URL}/`);
    await page.getByRole('tab', { name: 'Criar conta' }).click();
    await page.getByLabel('Seu nome', { exact: true }).fill(person.name);
    await page.getByLabel('E-mail', { exact: true }).fill(person.email);
    await page.getByLabel('Senha', { exact: true }).fill(person.password);
    await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
    await page.getByRole('button', { name: 'Criar conta grátis' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
    await page.goto(`${WEB_URL}/empresas/nova`);
    await page.getByLabel(/Nome do negócio/).fill('Pastelaria do Zé');
    await page.getByLabel(/WhatsApp do negócio/).pressSequentially('62999991234');
    await page.getByRole('checkbox', { name: 'Dita' }).check();
    await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
    await page.getByRole('button', { name: 'Cadastrar o meu negócio' }).click();
    await expect(page).toHaveURL(/\/empresas\/[0-9a-f-]{36}$/);
    orgBase = page.url();
  });

  for (const [name, path] of [
    ['início', '/'],
    ['perfil', '/perfil'],
    ['segurança', '/seguranca'],
    ['privacidade', '/privacidade'],
    ['nova empresa', '/empresas/nova'],
  ] as const) {
    test(name, async () => {
      await expectScore(name, `${WEB_URL}${path}`, MIN_PORTAL);
    });
  }

  for (const [name, suffix] of [
    ['dados da empresa', ''],
    ['equipe', '/equipe'],
    ['aplicativos', '/aplicativos'],
    ['plano', '/plano'],
    ['suporte', '/suporte'],
  ] as const) {
    test(name, async () => {
      await page.goto(`${orgBase}${suffix}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectScore(name, `${orgBase}${suffix}`, MIN_PORTAL);
    });
  }
});

test.describe('tema claro (contraste nos dois temas)', () => {
  test.beforeAll(async () => {
    await page.goto(`${WEB_URL}/entrar`);
    await page.evaluate(() => localStorage.setItem('conta:theme', 'light'));
    await context.clearCookies(); // sem a sessão do Core, o login volta a aparecer (a do portal fica no armazenamento)
  });

  test('login (interação), entrada e esqueci a senha', async () => {
    await authorize(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expectScore('entrar (claro)', page.url(), MIN_LOGIN);
    await authorize(page, { screen_hint: 'signup' });
    await expectScore('criar conta (claro)', page.url(), MIN_LOGIN);
    await expectScore('/entrar (claro)', `${WEB_URL}/entrar`, MIN_LOGIN);
    await expectScore('esqueci a senha (claro)', `${WEB_URL}/esqueci-senha`, MIN_LOGIN);
  });

  for (const [name, suffix] of [
    ['início', null],
    ['equipe', '/equipe'],
    ['plano', '/plano'],
    ['suporte', '/suporte'],
    ['dados da empresa', ''],
  ] as const) {
    test(`${name} (claro)`, async () => {
      const url = suffix === null ? `${WEB_URL}/` : `${orgBase}${suffix}`;
      await expectScore(`${name} (claro)`, url, MIN_PORTAL);
    });
  }
});
