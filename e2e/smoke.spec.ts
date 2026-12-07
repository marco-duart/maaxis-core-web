import { expect, test } from '@playwright/test';

// W0: o Vite abre, o proxy leva /api e /interaction/*/api ao Core real, e a página interna do SPA vem do Vite.
// Desde o W2 o `/` é o portal (exige login e leva ao login do Core); as telas públicas daqui usam `/entrar`.

test('o proxy leva /api ao Core: documentos legais ativos', async ({ request }) => {
  const res = await request.get('/api/v1/legal/active');
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { items: { kind: string }[] };
  const kinds = body.items.map((i) => i.kind);
  expect(kinds).toEqual(expect.arrayContaining(['ACCOUNT_TERMS', 'PRIVACY', 'ORG_TERMS']));
});

test('o proxy de /interaction manda só /api ao Core e deixa a página para o Vite', async ({ request }) => {
  const api = await request.get('/interaction/uid-que-nao-existe/api/details');
  expect(api.status()).toBe(410); // resposta do Core: INTERACTION_EXPIRED
  expect(((await api.json()) as { code: string }).code).toBe('INTERACTION_EXPIRED');

  const page = await request.get('/interaction/uid-que-nao-existe');
  expect(page.status()).toBe(200);
  expect(await page.text()).toContain('<div id="root">'); // o HTML do SPA, servido pelo Vite
});

test('o portal abre sem erros no console', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`erro: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  await page.goto('/entrar');
  await expect(page.getByRole('heading', { name: 'Minha conta Maaxis' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('rota desconhecida mostra a página 404 e o caminho de volta', async ({ page }) => {
  await page.goto('/nao-existe');
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  // sem sessão, o início é o portal: o link leva ao login do Core
  await page.getByRole('link', { name: 'Voltar para o início' }).click();
  await expect(page).toHaveURL(/\/interaction\//);
});

test('em 360 px não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/entrar', '/nao-existe']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('a troca de aparência muda o tema e lembra a escolha', async ({ page }) => {
  await page.goto('/entrar');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /Aparência/ }).click(); // dark → light
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('os ícones da marca são servidos (cabeçalho, aba do navegador e tela inicial do iPhone)', async ({ page, request }) => {
  await page.goto('/entrar');
  const hrefs = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual(['/maaxis-core-icon.svg', '/favicon-32.png', '/apple-touch-icon.png']);
  for (const href of hrefs) {
    const res = await request.get(href ?? '');
    expect(res.status(), href ?? '').toBe(200);
    expect(res.headers()['content-type'], href ?? '').toMatch(/^image\//);
  }
  const logo = page.locator('header img[src="/maaxis-core-icon.svg"]');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0); // o SVG carregou de fato
});

test('as cores de cada tema chegam à tela (fundo e texto)', async ({ page }) => {
  const colors = () => page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, fg: getComputedStyle(document.body).color }));
  await page.goto('/entrar');
  // o body anima a troca de cor por 0,15 s: espera a cor assentar em vez de olhar no meio da transição
  await expect.poll(colors).toEqual({ bg: 'rgb(7, 9, 20)', fg: 'rgb(238, 241, 255)' }); // escuro: #070914 / #EEF1FF
  await page.getByRole('button', { name: /Aparência/ }).click();
  await expect.poll(colors).toEqual({ bg: 'rgb(244, 245, 251)', fg: 'rgb(18, 22, 43)' }); // claro: #F4F5FB / #12162B
});
