import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Dev: o Vite roda na 5180 (URL cadastrada para o cliente `maaxis-conta` em config/clients.dev.json do Core) e encaminha ao Core
// /api e /interaction. O Core NÃO responde CORS em /api/v1, então sem este proxy o portal não funciona em desenvolvimento.
// /oidc não passa pelo proxy: o navegador fala direto com o Core (o CORS dele vale por `webOrigins` do cliente).
// Em /interaction só o que termina em /api/* vai ao Core: o resto (/interaction/<uid>) é a página do SPA (docs/API-INTERACAO.md §6).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const coreTarget = env['VITE_CORE_PROXY_TARGET'] || 'http://localhost:3030';
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        'styled-system': fileURLToPath(new URL('./styled-system', import.meta.url)),
      },
    },
    server: {
      port: 5180,
      strictPort: true,
      proxy: {
        '/api': { target: coreTarget, changeOrigin: false },
        '/interaction': { target: coreTarget, changeOrigin: false, bypass: (req) => (req.url?.includes('/api/') ? undefined : req.url) },
      },
    },
  };
});
