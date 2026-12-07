import { expect, test } from '@playwright/test';

// W0: o Vite abre, o proxy leva /api e /interaction/*/api ao Core real, e a página interna do SPA vem do Vite.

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
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Minha conta Maaxis' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('rota desconhecida mostra a página 404 e o caminho de volta', async ({ page }) => {
  await page.goto('/nao-existe');
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  await page.getByRole('link', { name: 'Voltar para o início' }).click();
  await expect(page).toHaveURL('/');
});

test('em 360 px não há rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/', '/nao-existe']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('a troca de aparência muda o tema e lembra a escolha', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /Aparência/ }).click(); // dark → light
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
