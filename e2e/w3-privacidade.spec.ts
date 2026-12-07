import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { PLATFORM_USER, WEB_URL } from './env';
import { newPerson } from './helpers';

// W3 (project.md §8): baixar meus dados, equipe Maaxis abre e encerra sessão (usuário de plataforma criado pela CLI
// `platform-users` no globalSetup), excluir empresa e excluir conta, com o login OIDC de verdade.
test.describe.configure({ mode: 'serial' });

const owner = { ...newPerson(), name: 'Dona Ana', email: `dona.${Date.now().toString(36)}@exemplo.com` };
const COMPANY = 'Doces da Dona Ana';
const REASON = 'Ajudar a ligar o cardápio';

let ownerContext: BrowserContext;
let ownerPage: Page;
test.beforeAll(async ({ browser }) => {
  ownerContext = await browser.newContext({ locale: 'pt-BR', baseURL: WEB_URL, acceptDownloads: true });
  ownerPage = await ownerContext.newPage();
});
test.afterAll(async () => {
  await ownerContext.close();
});

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

test('a dona cria a conta e cadastra a empresa', async () => {
  const page = ownerPage;
  await page.goto('/');
  await page.getByRole('tab', { name: 'Criar conta' }).click();
  await field(page, 'Seu nome').fill(owner.name);
  await field(page, 'E-mail').fill(owner.email);
  await field(page, 'Senha').fill(owner.password);
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Criar conta grátis' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Olá, Dona' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Equipe Maaxis' })).toHaveCount(0); // não é da equipe Maaxis

  await page.goto('/empresas/nova');
  await page.getByLabel(/Nome do negócio/).fill(COMPANY);
  await page.getByLabel(/WhatsApp do negócio/).pressSequentially('62999991234');
  await page.getByRole('checkbox', { name: 'Dita' }).check();
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Cadastrar o meu negócio' }).click();
  await expect(page.getByRole('heading', { level: 1, name: COMPANY })).toBeVisible();
});

test('quem não é da equipe Maaxis vê a página 404 em /equipe-maaxis', async () => {
  await ownerPage.goto('/equipe-maaxis');
  await expect(ownerPage.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
});

test('a equipe Maaxis busca a empresa, abre a sessão, vê o app e encerra', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'pt-BR', baseURL: WEB_URL });
  const page = await context.newPage();
  await page.goto('/equipe-maaxis'); // sem sessão, entra pelo login de verdade e volta para cá
  await field(page, 'E-mail').fill(PLATFORM_USER.email);
  await field(page, 'Senha').fill(PLATFORM_USER.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Equipe Maaxis' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Equipe Maaxis', exact: true })).toBeVisible();
  await expect(page.getByText('Você não tem nenhuma sessão aberta.')).toBeVisible();

  await page.getByLabel('Nome, CPF/CNPJ ou e-mail do dono').fill('Doces da Dona');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByText(`Dono: ${owner.name} (${owner.email})`)).toBeVisible();
  await page.getByRole('button', { name: `Abrir sessão em ${COMPANY}` }).click();
  await page.getByLabel(/Motivo/).fill(REASON);
  await page.getByLabel('Por quanto tempo?').selectOption('2');
  await page.getByRole('dialog').getByRole('button', { name: 'Abrir sessão' }).click();

  const open = page.getByRole('region', { name: 'Sessões abertas' });
  await expect(open.getByRole('heading', { name: COMPANY })).toBeVisible();
  await expect(open.getByText(new RegExp(`Motivo: ${REASON}`))).toBeVisible();
  await expect(open.getByRole('link', { name: 'Abrir Dita' })).toHaveAttribute('target', '_blank');

  // a dona vê a entrada da equipe no histórico da empresa
  await ownerPage.goto('/');
  await ownerPage.getByRole('link', { name: new RegExp(COMPANY) }).first().click();
  await ownerPage.getByRole('link', { name: 'Suporte', exact: true }).click();
  await expect(ownerPage.getByText(`Motivo: ${REASON}`)).toBeVisible();
  await expect(ownerPage.getByText('Aberta agora')).toBeVisible();

  await open.getByRole('button', { name: `Encerrar a sessão em ${COMPANY}` }).click();
  await expect(page.getByText(`Sessão encerrada em ${COMPANY}.`)).toBeVisible();
  await expect(page.getByText('Você não tem nenhuma sessão aberta.')).toBeVisible();
  await ownerPage.reload();
  await expect(ownerPage.getByText(/^Durou /)).toBeVisible();
  await context.close();
});

test('a dona baixa os dados dela como arquivo .json', async () => {
  const page = ownerPage;
  await page.goto('/privacidade');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar os meus dados' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^meus-dados-maaxis-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const data = JSON.parse(readFileSync(path, 'utf8')) as { account: { email: string; name: string }; organizations: { name: string; role: string }[]; consents: unknown[] };
  expect(data.account.email).toBe(owner.email);
  expect(data.organizations).toEqual([expect.objectContaining({ name: COMPANY, role: 'OWNER' })]);
  expect(data.consents.length).toBeGreaterThan(0);
  expect(JSON.stringify(data)).not.toMatch(/passwordHash|password_hash|"password"/i); // nenhum segredo no arquivo
  await expect(page.getByText('Pronto! O arquivo com os seus dados foi baixado.')).toBeVisible();
});

test('a dona exclui a empresa: nome e senha conferidos', async () => {
  const page = ownerPage;
  await page.goto('/privacidade');
  await page.getByRole('button', { name: `Excluir a empresa ${COMPANY}` }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/Digite o nome da empresa/).fill(COMPANY.toLowerCase()); // maiúsculas importam
  await dialog.getByLabel('Sua senha').fill(owner.password);
  await dialog.getByRole('button', { name: 'Excluir a empresa' }).click();
  await expect(dialog.getByText(`O nome não confere. Digite exatamente: ${COMPANY}`)).toBeVisible();

  await dialog.getByLabel(/Digite o nome da empresa/).fill(COMPANY);
  await dialog.getByLabel('Sua senha').fill('senha errada 123');
  await dialog.getByRole('button', { name: 'Excluir a empresa' }).click();
  await expect(dialog.getByText('Senha incorreta.')).toBeVisible();

  await dialog.getByLabel('Sua senha').fill(owner.password);
  await dialog.getByRole('button', { name: 'Excluir a empresa' }).click();
  await expect(page.getByText(`A empresa ${COMPANY} foi excluída.`)).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Excluir uma empresa' })).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Cadastre o seu negócio' })).toBeVisible();
});

test('a dona exclui a conta e não consegue mais entrar', async () => {
  const page = ownerPage;
  await page.goto('/privacidade');
  await page.getByRole('button', { name: 'Excluir a minha conta' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Sua senha').fill('senha errada 123');
  await dialog.getByRole('button', { name: 'Excluir a minha conta' }).click();
  await expect(dialog.getByText('Senha incorreta.')).toBeVisible();
  await dialog.getByLabel('Sua senha').fill(owner.password);
  await dialog.getByRole('button', { name: 'Excluir a minha conta' }).click();

  await expect(page).toHaveURL(`${WEB_URL}/entrar`);
  await expect(page.getByRole('heading', { name: 'Sua conta foi excluída' })).toBeVisible();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/interaction\//);
  await field(page, 'E-mail').fill(owner.email);
  await field(page, 'Senha').fill(owner.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
});
