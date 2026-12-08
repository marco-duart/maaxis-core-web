// F5: os E2E de Recebimentos e da página pública rodam contra um Core de MENTIRA (e2e/mock/mock-core.ts), sem Postgres,
// sem o Core real e sem o axis-pay. Portas próprias: Vite 5380, Core de mentira 5381 (nunca 5180, 3030–3032).
export const MOCK_WEB_PORT = 5380;
export const MOCK_WEB_URL = `http://localhost:${MOCK_WEB_PORT}`;
export const MOCK_CORE_PORT = 5381;
export const MOCK_CORE_URL = `http://localhost:${MOCK_CORE_PORT}`;
export const MOCK_ORG_ID = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f4a5b';
/** 43 caracteres base64url, como o Core gera; só existe neste mock. */
export const MOCK_TOKEN = 'T'.repeat(43);
export const MOCK_CLIENT_ID = 'maaxis-conta';
