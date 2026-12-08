import { defineConfig, devices } from '@playwright/test';
import { MOCK_CORE_URL, MOCK_WEB_PORT, MOCK_WEB_URL } from './e2e/mock/env';

// F5 (Recebimentos e /pagar/:token): E2E sem o Core real, sem Postgres e sem o axis-pay. O Vite (porta 5380) fala com um Core
// de mentira (porta 5381, e2e/mock/mock-core.ts). Rode com `npm run test:e2e:mock`.
export default defineConfig({
  testDir: './e2e/mock',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: { baseURL: MOCK_WEB_URL, trace: 'retain-on-failure', locale: 'pt-BR' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { command: 'node e2e/mock/mock-core.ts', url: `${MOCK_CORE_URL}/__mock/health`, reuseExistingServer: false, timeout: 20_000 },
    {
      command: `npx vite --port ${MOCK_WEB_PORT} --strictPort`,
      url: MOCK_WEB_URL,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        VITE_CORE_PROXY_TARGET: MOCK_CORE_URL,
        VITE_MAAXIS_ISSUER: `${MOCK_CORE_URL}/oidc`,
        VITE_MAAXIS_CLIENT_ID: 'maaxis-conta',
        VITE_CORE_API_URL: '',
        VITE_SUPPORT_WHATSAPP: '5562994069668',
      },
    },
  ],
});
