import { expect, test, type Page } from '@playwright/test';
import { MOCK_ORG_ID, MOCK_TOKEN } from './env';
import { checkMobile, payNow, seen, setScenario, signIn } from './helpers';

// F5: Recebimentos (portal) e página pública /pagar/:token contra o Core de mentira (sem Core real, sem Postgres, sem axis-pay).
// Credenciais e dados de quem paga abaixo são sintéticos e só existem neste teste.
test.describe.configure({ mode: 'serial' });

const RECEBIMENTOS = `/empresas/${MOCK_ORG_ID}/recebimentos`;
const fakeKey = () => `TEST-${'z'.repeat(10)}-${Date.now()}`;
const FAKE_CPF = '52998224725'; // CPF de exemplo conhecido e público para testes de validação

/** Navegação e storage: nenhuma credencial pode parar no armazenamento do navegador. */
async function storageDump(page: Page): Promise<string> {
  return page.evaluate(() => JSON.stringify({ local: { ...window.localStorage }, session: { ...window.sessionStorage }, url: window.location.href }));
}

test.describe('portal: Recebimentos', () => {
  test.beforeEach(async ({ context }) => {
    await signIn(context);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('conecta o Mercado Pago, cria um link, copia e cancela', async ({ page }) => {
    await setScenario({ payments: 'NOT_CONFIGURED' });
    await page.goto(RECEBIMENTOS);
    await expect(page.getByRole('heading', { level: 2, name: 'Receber dos seus clientes' })).toBeVisible();
    await expect(page.getByText(/O dinheiro cai direto na conta do Mercado Pago/)).toBeVisible();
    await page.getByRole('button', { name: 'Conectar Mercado Pago' }).click();
    const secret = fakeKey();
    const pub = fakeKey();
    await expect(page.getByLabel(/Chave de acesso/)).toHaveAttribute('type', 'password');
    await page.getByLabel(/Chave de acesso/).fill(secret);
    await page.getByLabel('Chave pública', { exact: false }).fill(pub);
    await page.getByRole('button', { name: 'Conectar Mercado Pago' }).last().click();
    await expect(page.getByText('Conectado', { exact: true })).toBeVisible();
    await expect(page.getByLabel(/Chave de acesso/)).toHaveCount(0);
    const dump = await storageDump(page);
    expect(dump).not.toContain(secret);
    expect(dump).not.toContain(pub);

    // transações: totais, lista e "Carregar mais"
    await expect(page.getByRole('list', { name: 'Lista de transações' }).getByRole('listitem')).toHaveCount(2);
    await page.getByRole('button', { name: 'Carregar mais' }).click();
    await expect(page.getByRole('list', { name: 'Lista de transações' }).getByRole('listitem')).toHaveCount(3);

    // novo link
    await page.getByRole('button', { name: 'Novo link' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Descrição/).fill('Consulta de sexta');
    await dialog.getByLabel(/Valor/).pressSequentially('1234,5');
    await expect(dialog.getByLabel(/Valor/)).toHaveValue('1.234,5');
    await dialog.getByRole('button', { name: 'Criar link' }).click();
    await expect(page.getByRole('heading', { name: 'Link criado' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Copiar link' }).click();
    await expect(page.getByText('Link copiado.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`/pagar/${MOCK_TOKEN}`);
    await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click();

    const row = page.getByRole('listitem').filter({ hasText: 'Consulta de sexta' });
    await expect(row.getByText('R$ 1.234,50')).toBeVisible();
    await expect(row.getByText('Aguardando')).toBeVisible();
    await row.getByRole('button', { name: /Cancelar o link/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar o link' }).click();
    await expect(row.getByText('Cancelado')).toBeVisible();

    // nada de segredo foi pedido por URL
    const calls = await seen();
    expect(calls.some((c) => c.includes(secret))).toBe(false);
  });

  test('sem o direito no plano mostra o Suporte Axis; quem é da equipe não vê o item nem a tela', async ({ page }) => {
    await setScenario({ plan: 'free' });
    await page.goto(RECEBIMENTOS);
    await expect(page.getByRole('link', { name: /Recebimentos/ }).getByText('Suporte Axis')).toBeVisible();
    await expect(page.getByText('Disponível com o Suporte Axis')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Conectar Mercado Pago' })).toHaveCount(0);

    await setScenario({ role: 'MEMBER' });
    await page.goto(RECEBIMENTOS);
    await expect(page.getByText('Você não tem acesso a esta área')).toBeVisible();
    await expect(page.getByRole('link', { name: /Recebimentos/ })).toHaveCount(0);
  });

  test('em 360 px: sem rolagem lateral e áreas de toque de 44 px', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'pt-BR' });
    await signIn(context);
    const page = await context.newPage();
    await setScenario({ payments: 'ACTIVE', txCount: 3 });
    await page.goto(RECEBIMENTOS);
    await expect(page.getByRole('list', { name: 'Lista de transações' })).toBeVisible();
    await checkMobile(page, 'recebimentos conectado');
    await page.getByRole('button', { name: 'Novo link' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await checkMobile(page, 'novo link');
    await context.close();
  });
});

test.describe('página pública /pagar/:token', () => {
  test('Pix: preenche, gera, mostra o código e passa a "Pago" sozinho', async ({ page }) => {
    await setScenario({ publicStatus: 'ACTIVE' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Pastelaria do Zé' })).toBeVisible();
    await expect(page.getByText('R$ 49,90')).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer');
    await page.getByLabel(/Seu nome completo/).fill('Maria Teste');
    await page.getByLabel(/CPF ou CNPJ/).pressSequentially(FAKE_CPF);
    await expect(page.getByLabel(/CPF ou CNPJ/)).toHaveValue('529.982.247-25');
    await page.getByLabel(/E-mail/).fill('maria@exemplo.com');
    await page.getByRole('button', { name: 'Gerar Pix' }).click();
    const heading = page.getByRole('heading', { name: 'Pague com Pix' });
    await expect(heading).toBeFocused();
    await expect(page.getByLabel('Pix copia e cola')).toHaveValue('00020126-copia-e-cola-de-mentira');
    expect(await storageDump(page)).not.toContain(FAKE_CPF);
    await payNow();
    await expect(page.getByText('Pagamento recebido. Obrigado!')).toBeVisible({ timeout: 12_000 }); // a página confere a cada 5 s
    expect(await page.content()).not.toContain('Maria Teste');
  });

  test('boleto: o endereço só aparece no boleto e o PDF abre em nova aba com rel seguro', async ({ page }) => {
    await setScenario({ publicStatus: 'ACTIVE' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await expect(page.getByLabel(/CEP/)).toHaveCount(0);
    await page.getByRole('radio', { name: 'Boleto' }).check();
    await page.getByLabel(/Seu nome completo/).fill('Maria Teste');
    await page.getByLabel(/CPF ou CNPJ/).fill(FAKE_CPF);
    await page.getByLabel(/CEP/).pressSequentially('74000000');
    await expect(page.getByLabel(/CEP/)).toHaveValue('74000-000');
    await page.getByLabel('Rua', { exact: false }).fill('Rua das Flores');
    await page.getByLabel(/Número/).fill('10');
    await page.getByLabel(/Bairro/).fill('Centro');
    await page.getByLabel(/Cidade/).fill('Goiânia');
    await page.getByLabel(/Estado/).selectOption('GO');
    await page.getByRole('button', { name: 'Gerar boleto' }).click();
    await expect(page.getByRole('heading', { name: 'Pague com boleto' })).toBeVisible();
    await expect(page.getByText('Vence em 11/12/2026.', { exact: false })).toBeVisible();
    const pdf = page.getByRole('link', { name: 'Abrir boleto (PDF)' });
    await expect(pdf).toHaveAttribute('target', '_blank');
    await expect(pdf).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('erro de campo do servidor, link inexistente e links já encerrados', async ({ page }) => {
    await setScenario({ publicStatus: 'ACTIVE' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await page.getByLabel(/Seu nome completo/).fill('Maria Teste');
    await page.getByLabel(/CPF ou CNPJ/).fill('00000000000');
    await page.getByRole('button', { name: 'Gerar Pix' }).click();
    await expect(page.getByText('CPF inválido.')).toBeVisible(); // barrado no cliente: dígitos verificadores

    await page.goto('/pagar/token-que-nao-existe');
    await expect(page.getByText('Link não encontrado')).toBeVisible();
    for (const [status, text] of [['EXPIRED', 'Este link venceu'], ['CANCELED', 'Este link foi cancelado'], ['REFUNDED', 'Este pagamento foi devolvido'], ['PAID', 'Pagamento recebido. Obrigado!']] as const) {
      await setScenario({ publicStatus: status });
      await page.goto(`/pagar/${MOCK_TOKEN}`);
      await expect(page.getByText(text)).toBeVisible();
      await expect(page.getByRole('form')).toHaveCount(0);
    }
  });

  test('em 360 px: formulário, Pix e boleto sem rolagem lateral e com áreas de toque de 44 px', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'pt-BR' });
    const page = await context.newPage();
    await setScenario({ publicStatus: 'ACTIVE' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await expect(page.getByRole('form', { name: 'Dados para pagar' })).toBeVisible();
    await checkMobile(page, 'pagar: formulário Pix');
    await page.getByRole('radio', { name: 'Boleto' }).check();
    await checkMobile(page, 'pagar: formulário boleto');
    await setScenario({ publicStatus: 'ACTIVE', publicPending: 'pix' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await expect(page.getByRole('heading', { name: 'Pague com Pix' })).toBeVisible();
    await checkMobile(page, 'pagar: Pix');
    await setScenario({ publicStatus: 'ACTIVE', publicPending: 'boleto' });
    await page.goto(`/pagar/${MOCK_TOKEN}`);
    await expect(page.getByRole('heading', { name: 'Pague com boleto' })).toBeVisible();
    await checkMobile(page, 'pagar: boleto');
    await context.close();
  });
});
