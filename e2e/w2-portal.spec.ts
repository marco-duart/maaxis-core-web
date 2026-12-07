import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { WEB_URL } from './env';
import { newPerson } from './helpers';

// W2 (project.md §8): o portal "Minha conta Maaxis" ponta a ponta, com o login OIDC de verdade (cliente `maaxis-conta`)
// contra o Core de verdade: entrar, cadastrar a empresa com os Termos, convidar pelo WhatsApp, aceitar o convite em outro
// navegador, ligar um aplicativo, ver o plano, trocar a senha e voltar ao login. Os passos seguem em série.
test.describe.configure({ mode: 'serial' });

const owner = newPerson();
const guest = { ...newPerson(), name: 'Zé Atendente', email: `ze.${Date.now().toString(36)}@exemplo.com` };
const COMPANY = 'Pastelaria do Zé';
let inviteLink = '';
const newPassword = 'outra senha boa 2027';

// O dono usa o MESMO navegador do começo ao fim: a sessão do portal fica no armazenamento dele (uma página nova por teste a perderia).
let context: BrowserContext;
let page: Page;
test.beforeAll(async ({ browser }) => {
  context = await browser.newContext({ locale: 'pt-BR', baseURL: WEB_URL });
  page = await context.newPage();
});
test.afterAll(async () => {
  await context.close();
});

const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

/** Cria a conta pela tela de login do Core (aba "Criar conta") e espera o portal abrir. */
async function signUp(page: Page, person: { name: string; email: string; password: string }) {
  await expect(page).toHaveURL(new RegExp(`^${WEB_URL.replace(/[.]/g, '\\.')}/interaction/[^/?#]+$`));
  await page.getByRole('tab', { name: 'Criar conta' }).click();
  await field(page, 'Seu nome').fill(person.name);
  await field(page, 'E-mail').fill(person.email);
  await field(page, 'Senha').fill(person.password);
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Criar conta grátis' }).click();
}

test('o dono entra no portal pelo login de verdade e cria a conta', async () => {
  await page.goto('/'); // sem sessão, o portal leva sozinho para o login do Core
  await signUp(page, owner);
  await expect(page).toHaveURL(`${WEB_URL}/`);
  await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
  // o menu mostra o nome e a sessão sobrevive a um recarregamento (guardada no navegador)
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cadastre o seu negócio' })).toBeVisible();
});

test('cadastra a empresa aceitando os Termos e liga o Dita', async () => {
  await page.goto('/empresas/nova');
  // sem aceitar os Termos o cadastro não segue
  await page.getByLabel(/Nome do negócio/).fill(COMPANY);
  await page.getByLabel(/WhatsApp do negócio/).pressSequentially('62999991234');
  await page.getByRole('checkbox', { name: 'Dita' }).check();
  await page.getByRole('button', { name: 'Cadastrar o meu negócio' }).click();
  await expect(page.getByText('Marque para continuar.')).toBeVisible();
  await expect(page).toHaveURL(`${WEB_URL}/empresas/nova`);

  await expect(page.getByRole('link', { name: 'os Termos de Uso da empresa' })).toHaveAttribute('target', '_blank');
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  await page.getByRole('button', { name: 'Cadastrar o meu negócio' }).click();

  await expect(page).toHaveURL(/\/empresas\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Negócio cadastrado!')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: COMPANY })).toBeVisible();
  // quem criou é o dono: tem Equipe e Suporte no menu
  await expect(page.getByRole('link', { name: 'Equipe', exact: true })).toBeVisible();
});

test('convida uma pessoa pelo WhatsApp e guarda o link do convite', async () => {
  await page.goto('/');
  await page.getByRole('link', { name: new RegExp(COMPANY) }).first().click();
  await page.getByRole('link', { name: 'Equipe', exact: true }).click();
  await page.getByRole('button', { name: 'Convidar pessoa' }).click();
  await page.getByLabel('Como enviar o convite?').selectOption('whatsapp');
  await page.getByLabel('WhatsApp da pessoa').pressSequentially('62988887777');
  await page.getByRole('checkbox', { name: /Dita/ }).check();
  await page.getByRole('button', { name: 'Criar convite' }).click();

  const send = page.getByRole('link', { name: 'Enviar pelo WhatsApp' });
  await expect(send).toBeVisible();
  const href = new URL((await send.getAttribute('href')) ?? '');
  expect(`${href.origin}${href.pathname}`).toBe('https://wa.me/5562988887777');
  const text = href.searchParams.get('text') ?? '';
  expect(text).toContain(COMPANY);
  const found = /https?:\/\/\S+\/convite\/[\w-]+/.exec(text);
  expect(found).not.toBeNull();
  // o Core monta o link com a URL pública dele (porta do Core); o portal do E2E mora em outra porta
  inviteLink = `${WEB_URL}${new URL(found?.[0] ?? '').pathname}`;
  await page.getByRole('button', { name: 'Fechar', exact: true }).last().click();
  await expect(page.getByRole('heading', { name: 'Convites esperando resposta' })).toBeVisible();
  await expect(page.getByText('(62) 98888-7777')).toBeVisible();
});

test('a pessoa convidada aceita em outro navegador, criando a conta, e vê o Dita', async ({ browser }) => {
  const guestContext = await browser.newContext({ locale: 'pt-BR' });
  const page = await guestContext.newPage();
  await page.goto(inviteLink);
  await expect(page.getByRole('heading', { level: 1, name: 'Você foi convidado' })).toBeVisible();
  await expect(page.getByText(new RegExp(`convidou você para a empresa ${COMPANY}, como membro`))).toBeVisible();
  await page.getByRole('button', { name: 'Ainda não tenho conta' }).click();
  await signUp(page, guest);
  // depois de criar a conta, volta para o MESMO convite
  await expect(page).toHaveURL(inviteLink);
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pronto!' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Dita' })).toHaveAttribute('target', '_blank');
  await expect(page.getByRole('link', { name: 'MostraAi' })).toHaveCount(0);

  // a pessoa nova (equipe) vê a empresa, mas não vê Equipe nem Suporte, e não mexe nos aplicativos
  await page.getByRole('link', { name: 'Ver a minha conta' }).click();
  await page.getByRole('link', { name: new RegExp(COMPANY) }).first().click();
  await expect(page.getByRole('link', { name: 'Equipe', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Suporte', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Aplicativos', exact: true }).click();
  await expect(page.getByRole('button', { name: /Ativar|Desligar/ })).toHaveCount(0);
  await guestContext.close();
});

test('o dono vê a pessoa na equipe e o convite sai da lista de espera', async () => {
  await page.goto('/');
  await page.getByRole('link', { name: new RegExp(COMPANY) }).first().click();
  await page.getByRole('link', { name: 'Equipe', exact: true }).click();
  const row = page.getByRole('listitem').filter({ hasText: guest.name });
  await expect(row).toContainText('Dita: atendente');
  await expect(page.getByText('(62) 98888-7777')).toHaveCount(0);
});

test('liga o MostraAi, vê o plano gratuito e a permissão do suporte', async () => {
  await page.goto('/');
  await page.getByRole('link', { name: new RegExp(COMPANY) }).first().click();
  await page.getByRole('link', { name: 'Aplicativos', exact: true }).click();
  const mostra = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'MostraAi' }) });
  await expect(mostra.getByText('Desligado')).toBeVisible();
  await mostra.getByRole('button', { name: 'Ativar MostraAi grátis' }).click();
  await expect(page.getByText('MostraAi ligado para a sua empresa.')).toBeVisible();
  await expect(mostra.getByText('Ligado')).toBeVisible();

  await page.getByRole('link', { name: 'Plano', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Plano Gratuito' })).toBeVisible();
  await expect(page.getByText('Pessoas na equipe', { exact: true })).toBeVisible();
  const cta = page.getByRole('link', { name: 'Quero o Suporte Axis' });
  expect(await cta.getAttribute('href')).toContain('https://wa.me/5562994069668');

  await page.getByRole('link', { name: 'Suporte', exact: true }).click();
  const permission = page.getByRole('switch', { name: /Permitir que a equipe M.A. Axis entre/ });
  // o Core cria a empresa com a permissão LIGADA (project.md do Core, §11): o dono pode desligar e ligar de novo
  await expect(permission).toBeChecked();
  await expect(page.getByText('A equipe M.A. Axis ainda não entrou na sua conta.')).toBeVisible();
  await permission.click();
  await expect(page.getByText('A equipe M.A. Axis não pode mais entrar na sua conta.')).toBeVisible();
  await expect(permission).not.toBeChecked();
  await permission.click();
  await expect(page.getByText('A equipe M.A. Axis pode entrar na sua conta quando você pedir ajuda.')).toBeVisible();
  await expect(permission).toBeChecked();
});

test('o dono troca a senha, volta para o login e entra com a senha nova', async () => {
  await page.goto('/seguranca');
  await expect(page.getByRole('heading', { level: 1, name: 'Segurança' })).toBeVisible();
  await expect(page.getByText('Este aparelho', { exact: true })).toBeVisible();

  await field(page, 'Senha atual').fill('senha errada 123');
  await field(page, 'Senha nova').fill(newPassword);
  await field(page, 'Repita a senha nova').fill(newPassword);
  await page.getByRole('button', { name: 'Trocar a senha' }).click();
  await expect(page.getByText('Senha atual não confere.')).toBeVisible();

  await field(page, 'Senha atual').fill(owner.password);
  await page.getByRole('button', { name: 'Trocar a senha' }).click();
  // o Core derruba todas as sessões: o portal esquece a daqui e mostra o login com o aviso
  await expect(page).toHaveURL(`${WEB_URL}/entrar`);
  await expect(page.getByText('Senha trocada. Entre de novo com a nova senha.')).toBeVisible();

  // a senha antiga não vale mais; a nova entra e leva de volta ao portal
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/interaction/'));
  await field(page, 'E-mail').fill(owner.email);
  await field(page, 'Senha').fill(owner.password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.');
  await field(page, 'Senha').fill(newPassword);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(`${WEB_URL}/`);
  await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
});

test('sair: o botão Sair volta para a tela de entrada com o aviso', async () => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(`${WEB_URL}/entrar`);
  await expect(page.getByRole('heading', { name: 'Você saiu da sua conta' })).toBeVisible();
  // recém-saiu: abrir uma tela protegida NÃO joga a pessoa de volta no login sozinho, mostra a tela de entrada
  await page.goto('/perfil');
  await expect(page).toHaveURL(`${WEB_URL}/entrar`);
  // e entrar de novo pede o login de verdade (a sessão do Core também terminou)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/interaction/'));
  await expect(field(page, 'E-mail')).toBeVisible();
});
