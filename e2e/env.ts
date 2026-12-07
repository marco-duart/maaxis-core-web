import { fileURLToPath } from 'node:url';

// Valores compartilhados entre playwright.config.ts e o globalSetup.
export const WEB_PORT = 5180; // URL cadastrada para o cliente `maaxis-conta` em config/clients.dev.json do Core
export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const CORE_PORT = Number(process.env['E2E_CORE_PORT'] ?? 3030);
export const CORE_URL = `http://localhost:${CORE_PORT}`;
export const CORE_DIR = fileURLToPath(new URL('../../maaxis-core-server', import.meta.url));
export const WEB_DIR = fileURLToPath(new URL('..', import.meta.url));
/** Banco só do E2E: recriado a cada execução; nunca o banco de desenvolvimento do Core. */
export const E2E_DB = 'maaxis_core_web_e2e';
/** Postgres descartável do Core (`npm run db:dev:start` no maaxis-core-server). */
export const PG_HOST = process.env['E2E_PG_HOST'] ?? '127.0.0.1';
export const PG_PORT = Number(process.env['E2E_PG_PORT'] ?? 55434);
export const PG_ADMIN_URL = `postgres://postgres@${PG_HOST}:${PG_PORT}/postgres`;
export const E2E_DB_URL = `postgres://postgres@${PG_HOST}:${PG_PORT}/${E2E_DB}`;
/** Pessoa da equipe Maaxis criada pela CLI `platform-users:create` do Core no `globalSetup` (só existe no banco do E2E). */
export const PLATFORM_USER = { name: 'Carla da Axis', email: 'carla.axis@exemplo.com', password: 'equipe axis forte 2026' } as const;
