import { expect, test, type Page } from '@playwright/test';
import { authorize, expectCallback, mailLink, mailMark, newPerson, RASTTRO } from './helpers';

// W1 (project.md §8): a tela de login pela interação REAL de um cliente (rasttro-web), contra o Core de verdade.
// Uma pessoa por execução; os testes seguem em série e reaproveitam a conta criada no primeiro.
test.describe.configure({ mode: 'serial' });

const person = newPerson();
let newPassword = '';

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

test('cadastro: screen_hint=signup abre em Criar conta e termina de volta no app com code e state', async ({ page }) => {
  const sinceMail = mailMark();
  const { state } = await authorize(page, { screen_hint: 'signup' });
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar no Rasttro com sua conta Maaxis' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Criar conta', selected: true })).toBeVisible();

  await field(page, 'Seu nome').fill(person.name);
  await field(page, 'E-mail').fill(person.email);
  await page.getByLabel('WhatsApp (opcional)').pressSequentially('62999991234');
  await expect(page.getByLabel('WhatsApp (opcional)')).toHaveValue(person.phone);
  await field(page, 'Senha').fill(person.password);
  await expect(page.getByText('Senha forte')).toBeVisible();
  // os links dos Termos vêm do Core (documentos ativos) e abrem em outra aba
  await expect(page.getByRole('link', { name: 'Termos de Uso' })).toHaveAttribute('target', '_blank');
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Criar conta grátis' }).click();

  const params = await expectCallback(page);
  expect(params.get('state')).toBe(state);
  expect(params.get('code')).toMatch(/\S{10,}/);
  expect(params.get('error')).toBeNull();
  // o cadastro dispara o e-mail de confirmação (guardado para o teste de verificação)
  await expect.poll(() => mailLink('verificar-email', sinceMail), { timeout: 15_000 }).not.toBeNull();
});

test('a tela usa a cor do app que pediu a entrada, com texto legível nos dois temas', async ({ page }) => {
  await authorize(page);
  const button = page.getByRole('button', { name: 'Entrar', exact: true });
  const look = () => button.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color }));
  // âmbar do Rasttro (#F59E0B) com texto escuro (#060814): AA. No tema claro o padrão do tema seria branco (≈ 2:1), por isso a cor do texto também vem do app.
  await expect.poll(look).toEqual({ bg: 'rgb(245, 158, 11)', fg: 'rgb(6, 8, 20)' });
  await page.getByRole('button', { name: /Aparência/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(look).toEqual({ bg: 'rgb(245, 158, 11)', fg: 'rgb(6, 8, 20)' });
  // a aba escolhida usa a mesma regra
  const tab = page.getByRole('tab', { name: 'Entrar', selected: true });
  await expect.poll(() => tab.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(6, 8, 20)');
  // o passar do mouse troca o fundo (variável do hover) e continua legível
  await button.hover();
  await expect.poll(async () => (await look()).bg).not.toBe('rgb(245, 158, 11)');
});

test('login: senha errada mostra o aviso; a certa volta ao app com code e state', async ({ page, context }) => {
  await context.clearCookies(); // sem a sessão do cadastro, o Core pede o login de novo
  const { state } = await authorize(page);
  await expect(page.getByRole('tab', { name: 'Entrar', selected: true })).toBeVisible();
  await expect(field(page, 'E-mail')).toBeFocused();

  await field(page, 'E-mail').fill(person.email);
  await field(page, 'Senha').fill('senha errada 123');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');

  await field(page, 'Senha').fill(person.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const params = await expectCallback(page);
  expect(params.get('state')).toBe(state);
  expect(params.get('code')).toMatch(/\S{10,}/);
});

test('login_hint chega com o e-mail preenchido e o foco na senha', async ({ page, context }) => {
  await context.clearCookies();
  await authorize(page, { login_hint: person.email });
  await expect(field(page, 'E-mail')).toHaveValue(person.email);
  await expect(field(page, 'Senha')).toBeFocused();
});

test('criar conta com e-mail que já existe leva à aba Entrar, com o e-mail preenchido', async ({ page, context }) => {
  await context.clearCookies();
  await authorize(page, { screen_hint: 'signup' });
  await field(page, 'Seu nome').fill('Outra Ana');
  await field(page, 'E-mail').fill(person.email);
  await field(page, 'Senha').fill('outra senha boa 2026');
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Criar conta grátis' }).click();
  await expect(page.getByRole('tab', { name: 'Entrar', selected: true })).toBeVisible();
  await expect(field(page, 'E-mail')).toHaveValue(person.email);
  await expect(page.getByRole('status')).toHaveText('Já existe uma conta com esse e-mail. Quer entrar?');
});

test('Cancelar devolve ao app com access_denied e o mesmo state', async ({ page, context }) => {
  await context.clearCookies();
  const { state } = await authorize(page);
  await page.getByRole('button', { name: 'Cancelar' }).click();
  const params = await expectCallback(page);
  expect(params.get('error')).toBe('access_denied');
  expect(params.get('state')).toBe(state);
});

test('interação expirada (ou inexistente): mensagem para voltar ao app, sem botão', async ({ page }) => {
  await page.goto('/interaction/uid-que-expirou');
  await expect(page.getByRole('heading', { level: 1, name: 'Link de entrada expirado' })).toBeVisible();
  await expect(page.getByText('Este link de entrada expirou. Volte ao aplicativo e toque em Entrar de novo.')).toBeVisible();
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(0);
});

test('interação já usada: abrir a mesma tela de novo mostra o link expirado', async ({ page, context }) => {
  await context.clearCookies();
  await authorize(page);
  const interactionUrl = page.url();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expectCallback(page);
  await page.goto(interactionUrl);
  await expect(page.getByRole('heading', { level: 1, name: 'Link de entrada expirado' })).toBeVisible();
});

test('esqueci a senha → link do e-mail → senha nova → entra só com a nova', async ({ page, context }) => {
  const since = mailMark();
  await page.goto('/esqueci-senha');
  await field(page, 'E-mail').fill(person.email);
  await page.getByRole('button', { name: 'Enviar o link' }).click();
  await expect(page.getByRole('status')).toContainText('Se existir uma conta com esse e-mail, mandamos um link');

  let link: string | null = null;
  await expect.poll(() => (link = mailLink('redefinir-senha', since)), { timeout: 15_000 }).not.toBeNull();
  await page.goto(link ?? '');
  newPassword = 'senha nova bem forte 2027';
  await field(page, 'Senha nova').fill(newPassword);
  await field(page, 'Repita a senha nova').fill(newPassword);
  await page.getByRole('button', { name: 'Salvar senha nova' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Senha alterada' })).toBeVisible();

  // o mesmo link não vale duas vezes (o Core só diz isso no envio: não há rota para consultar o link antes)
  await page.goto(link ?? '');
  await field(page, 'Senha nova').fill('outra senha qualquer 2028');
  await field(page, 'Repita a senha nova').fill('outra senha qualquer 2028');
  await page.getByRole('button', { name: 'Salvar senha nova' }).click();
  await expect(page.getByRole('alert')).toHaveText('Este link expirou ou já foi usado.');
  await expect(page.getByRole('link', { name: 'Pedir um link novo' })).toBeVisible();

  // a senha antiga deixou de valer; a nova entra
  await context.clearCookies();
  const { state } = await authorize(page);
  await field(page, 'E-mail').fill(person.email);
  await field(page, 'Senha').fill(person.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
  await field(page, 'Senha').fill(newPassword);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  expect((await expectCallback(page)).get('state')).toBe(state);
});

test('verificar e-mail: o link do cadastro confirma uma vez; repetir avisa sem assustar', async ({ page }) => {
  // o e-mail de confirmação saiu no cadastro (início da execução): procura desde o começo do log
  const link = mailLink('verificar-email', 0);
  expect(link, 'e-mail de confirmação no log do Core').not.toBeNull();
  await page.goto(link ?? '');
  await expect(page.getByRole('heading', { level: 1, name: 'E-mail confirmado' })).toBeVisible();

  await page.goto(link ?? '');
  await expect(page.getByRole('alert')).toHaveText('Este link expirou ou já foi usado.');
  await expect(page.getByText(/já tinha confirmado/)).toBeVisible();
});

test('convite que não existe: mensagem simples', async ({ page }) => {
  await page.goto(`/convite/${'x'.repeat(43)}`);
  await expect(page.getByRole('alert')).toHaveText('Este convite não vale mais. Peça um novo para quem convidou você.');
});

test('em 360 px a tela de entrada cabe, com botões de 48 px e sem rolagem lateral', async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 360, height: 740 });
  await authorize(page, { screen_hint: 'signup' });
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const submit = await page.getByRole('button', { name: 'Criar conta grátis' }).boundingBox();
  expect(submit?.height ?? 0).toBeGreaterThanOrEqual(48);
  for (const name of ['Entrar', 'Criar conta']) {
    const box = await page.getByRole('tab', { name }).boundingBox();
    expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
  }
});

test('o app que pediu é o que a tela mostra (Rasttro)', async ({ page, context }) => {
  await context.clearCookies();
  await authorize(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(RASTTRO.displayName);
});
