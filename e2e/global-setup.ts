import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createConnection } from 'node:net';
import { join } from 'node:path';
import { Client } from 'pg';
import { CORE_DIR, PLATFORM_USER, CORE_PORT, CORE_URL, E2E_DB, E2E_DB_URL, PG_ADMIN_URL, PG_HOST, PG_PORT, WEB_DIR, WEB_URL } from './env';

/**
 * Sobe o Core de verdade para os testes (project.md §8):
 *  1. confere o ambiente (Core ao lado, Postgres de dev no ar, portas livres);
 *  2. compila o Core e recria o banco `maaxis_core_web_e2e` (migrations + seeds);
 *  3. inicia `dist/main.api.js` contra esse banco e espera o /health.
 * Devolve a função de encerramento (derruba o Core pelo PID). Nada aqui toca no banco de desenvolvimento nem no `.env` do Core.
 */

const tail = (file: string, lines = 40): string => {
  try {
    return readFileSync(file, 'utf8').split('\n').slice(-lines).join('\n');
  } catch {
    return '(sem log)';
  }
};

/**
 * Ambiente do Core nos testes. Em vez de `--env-file` (que obedece ao .env do Core, inclusive a valores vazios que o schema dele
 * recusa), este código lê o .env (chaves, jwks, peppers), descarta o vazio e aplica por cima os valores do E2E:
 * banco próprio, portas, URLs e SEM e-mail real (SMTP_URL/OPS_ALERT_EMAIL ausentes: o e-mail sai só no log) nem Cloudinary
 * (uploads respondem 503 SERVICE_UNAVAILABLE, de forma previsível). O .env do Core nunca é alterado.
 */
function coreEnv(): NodeJS.ProcessEnv {
  const fromFile = parseEnv(readFileSync(join(CORE_DIR, '.env'), 'utf8'));
  const env: NodeJS.ProcessEnv = { ...fromFile, ...process.env };
  for (const [key, value] of Object.entries(env)) if (value === '') delete env[key];
  for (const key of ['SMTP_URL', 'OPS_ALERT_EMAIL', 'CLOUDINARY_URL']) delete env[key];
  return {
    ...env,
    NODE_ENV: 'development',
    DATABASE_URL: E2E_DB_URL,
    MIGRATE_DATABASE_URL: E2E_DB_URL,
    PORT_API: String(CORE_PORT),
    CORE_PUBLIC_URL: CORE_URL,
    OIDC_ISSUER: `${CORE_URL}/oidc`,
    CORE_WEB_URL: WEB_URL,
  };
}

/** Processo que terminou, por saída normal (`exitCode`) ou por sinal (`signalCode`; aí `exitCode` fica nulo). */
const hasExited = (child: ChildProcess): boolean => child.exitCode !== null || child.signalCode !== null;

const portInUse = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = createConnection({ port, host: '127.0.0.1' });
    socket.once('connect', () => (socket.destroy(), resolve(true)));
    socket.once('error', () => resolve(false));
  });

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv, label: string, input?: string): void {
  const result = spawnSync(cmd, args, { cwd: CORE_DIR, env, encoding: 'utf8', ...(input === undefined ? {} : { input }) });
  if (result.status !== 0) {
    const out = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.split('\n').slice(-40).join('\n');
    throw new Error(`Falhou: ${label} (saída ${result.status}).\n${out}`);
  }
}

async function waitForHealth(child: ChildProcess, logFile: string): Promise<void> {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (hasExited(child)) throw new Error(`O Core encerrou ao iniciar (saída ${child.exitCode ?? child.signalCode}). Fim do log:\n${tail(logFile)}`);
    try {
      const res = await fetch(`${CORE_URL}/health`);
      if (res.ok) return;
    } catch {
      /* ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`O Core não respondeu em ${CORE_URL}/health em 60 s. Fim do log:\n${tail(logFile)}`);
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  if (!existsSync(join(CORE_DIR, 'package.json'))) throw new Error(`Core não encontrado em ${CORE_DIR}. Clone o maaxis-core-server ao lado deste repositório.`);
  if (!existsSync(join(CORE_DIR, '.env'))) throw new Error(`Falta o .env do Core (${CORE_DIR}/.env). Siga o README do maaxis-core-server (cp .env.example .env, chaves, jwks).`);
  if (await portInUse(CORE_PORT)) throw new Error(`A porta ${CORE_PORT} já está em uso (Core de desenvolvimento ligado?). Pare-o ou rode com E2E_CORE_PORT=<outra porta>.`);

  const admin = new Client({ connectionString: PG_ADMIN_URL });
  try {
    await admin.connect();
  } catch {
    throw new Error(`Postgres de desenvolvimento do Core não responde em ${PG_HOST}:${PG_PORT}. Rode "npm run db:dev:start" em ${CORE_DIR}.`);
  }
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${E2E_DB} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${E2E_DB}`);
  } finally {
    await admin.end();
  }

  const env = coreEnv();

  if (!process.env['E2E_SKIP_CORE_BUILD']) run('npm', ['run', 'build'], env, 'npm run build no maaxis-core-server');
  run('node', ['dist/cli/index.js', 'db:migrate'], env, 'db:migrate do Core');
  run('node', ['dist/cli/index.js', 'db:seed'], env, 'db:seed do Core');
  // pessoa da equipe Maaxis para o E2E do W3 (a senha entra por stdin: não aparece na lista de processos)
  run('node', ['dist/cli/index.js', 'platform-users:create', '--email', PLATFORM_USER.email, '--name', PLATFORM_USER.name, '--role', 'MAAXIS_ADMIN', '--password-stdin'], env, 'platform-users:create do Core', `${PLATFORM_USER.password}\n`);

  const logDir = join(WEB_DIR, '.e2e');
  mkdirSync(logDir, { recursive: true });
  const logFile = join(logDir, 'core.log');
  const fd = openSync(logFile, 'w');
  const child = spawn('node', ['dist/main.api.js'], { cwd: CORE_DIR, env, stdio: ['ignore', fd, fd] });
  closeSync(fd);
  if (!child.pid) throw new Error('Não foi possível iniciar o Core.');
  const pid = child.pid;

  try {
    await waitForHealth(child, logFile);
  } catch (err) {
    child.kill('SIGTERM');
    throw err;
  }

  return async () => {
    if (hasExited(child)) return;
    process.kill(pid, 'SIGTERM'); // encerra só o PID guardado
    const deadline = Date.now() + 10_000;
    while (!hasExited(child) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
    if (!hasExited(child)) process.kill(pid, 'SIGKILL');
  };
}
