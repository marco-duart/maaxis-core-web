import { env } from './env';
import { buildApps } from './apps';

/** Os aplicativos do Início e da tela Aplicativos, já com os links do ambiente (VITE_APP_LINKS). */
export const APPS = buildApps(env.appLinks);
