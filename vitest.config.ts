import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Separado do vite.config.ts: sem proxy nem plugin do Panda. Os testes de componente usam jsdom.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'styled-system': fileURLToPath(new URL('./styled-system', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    globals: true,
    // URL absoluta: o Request do Node não aceita endereço relativo, e é por ele que o cliente da API monta as chamadas.
    env: { VITE_SUPPORT_WHATSAPP: '5500000000000', VITE_CORE_API_URL: 'http://core.test' },
  },
});
