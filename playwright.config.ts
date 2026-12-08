import { defineConfig, devices } from '@playwright/test';
import { CORE_URL, WEB_PORT, WEB_URL } from './e2e/env';

export default defineConfig({
  testDir: './e2e',
  // e2e/mock é da F5 e roda com playwright.mock.config.ts (Core de mentira, sem Postgres)
  testIgnore: ['mock/**'],
  globalSetup: './e2e/global-setup.ts',
  // Um Core e um banco só: os testes rodam em série.
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: { baseURL: WEB_URL, trace: 'retain-on-failure', locale: 'pt-BR' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx vite --port ${WEB_PORT} --strictPort`,
    url: WEB_URL,
    // Nunca reaproveitar um Vite já aberto: ele poderia estar apontando para o Core de desenvolvimento.
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      VITE_CORE_PROXY_TARGET: CORE_URL,
      VITE_MAAXIS_ISSUER: `${CORE_URL}/oidc`,
      VITE_MAAXIS_CLIENT_ID: 'maaxis-conta',
      VITE_CORE_API_URL: '',
      VITE_SUPPORT_WHATSAPP: '5562994069668',
    },
  },
});
