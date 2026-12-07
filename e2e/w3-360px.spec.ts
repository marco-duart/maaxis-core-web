import { expect, test, type Page } from '@playwright/test';
import { PLATFORM_USER, WEB_URL } from './env';
import { newPerson } from './helpers';

// W3 (§9): todos os fluxos funcionam em 360 px. Em cada tela: sem rolagem lateral na página, título visível e
// toda área de toque (botões, links de menu, campos, chaves) com pelo menos 44 px de altura.
test.describe.configure({ mode: 'serial' });
test.setTimeout(90_000);

const person = newPerson();
// nome único: o banco do E2E acumula empresas dos outros testes e a busca da equipe Maaxis acharia várias
const COMPANY = `Doceria ${Date.now().toString(36)}`;
let page: Page;
let orgBase = '';

test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({ locale: 'pt-BR', baseURL: WEB_URL, viewport: { width: 360, height: 740 } });
  page = await context.newPage();
});
test.afterAll(async () => {
  await page.context().close();
});

/** Controles que o dedo precisa acertar e que ficaram menores que 44 px de altura. */
async function smallTargets(p: Page): Promise<string[]> {
  return p.evaluate(() => {
    const selector = 'button, a[href].button, nav a, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea, [role=switch], [role=tab]';
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && el.closest('[hidden], [aria-hidden=true]') === null;
      })
      .filter((el) => Math.round(el.getBoundingClientRect().height) < 44)
      .map((el) => `${el.tagName.toLowerCase()}[${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}] ${Math.round(el.getBoundingClientRect().height)}px`);
  });
}

async function checkScreen(name: string) {
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${name}: rolagem lateral de ${overflow}px`).toBeLessThanOrEqual(0);
  expect(await smallTargets(page), `${name}: áreas de toque menores que 44 px`).toEqual([]);
}

test('entra, cadastra a empresa e confere as telas do portal', async () => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Criar conta' }).click();
  await page.getByLabel('Seu nome', { exact: true }).fill(person.name);
  await page.getByLabel('E-mail', { exact: true }).fill(person.email);
  await page.getByLabel('Senha', { exact: true }).fill(person.password);
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Criar conta grátis' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
  await checkScreen('início sem empresa');

  await page.goto('/empresas/nova');
  await checkScreen('cadastrar negócio');
  await page.getByLabel(/Nome do negócio/).fill(COMPANY);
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
] as const) {
  test(`${name} em 360 px`, async () => {
    await page.goto(path);
    await checkScreen(name);
  });
}

for (const [name, suffix] of [
  ['dados da empresa', ''],
  ['equipe', '/equipe'],
  ['aplicativos', '/aplicativos'],
  ['plano', '/plano'],
  ['suporte', '/suporte'],
] as const) {
  test(`${name} em 360 px`, async () => {
    await page.goto(`${orgBase}${suffix}`);
    await checkScreen(name);
  });
}

test('janelas (convidar, excluir empresa, excluir conta) em 360 px', async () => {
  await page.goto(`${orgBase}/equipe`);
  await page.getByRole('button', { name: 'Convidar pessoa' }).click();
  await page.getByLabel('Como enviar o convite?').selectOption('whatsapp');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cancelar' }).click();

  await page.goto('/privacidade');
  await page.getByRole('button', { name: `Excluir a empresa ${COMPANY}` }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: 'Excluir a minha conta' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('equipe Maaxis em 360 px', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'pt-BR', baseURL: WEB_URL, viewport: { width: 360, height: 740 } });
  const staff = await context.newPage();
  await staff.goto('/equipe-maaxis');
  await staff.getByLabel('E-mail', { exact: true }).fill(PLATFORM_USER.email);
  await staff.getByLabel('Senha', { exact: true }).fill(PLATFORM_USER.password);
  await staff.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(staff.getByRole('heading', { level: 1, name: 'Equipe Maaxis' })).toBeVisible();
  await staff.getByLabel('Nome, CPF/CNPJ ou e-mail do dono').fill(COMPANY);
  await staff.getByRole('button', { name: 'Buscar' }).click();
  await expect(staff.getByText(`Dono: ${person.name}`)).toBeVisible();
  expect(await staff.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await smallTargets(staff)).toEqual([]);
  await staff.getByRole('button', { name: `Abrir sessão em ${COMPANY}` }).click();
  await expect(staff.getByRole('dialog')).toBeVisible();
  expect(await smallTargets(staff)).toEqual([]);
  await context.close();
});
