import { z } from 'zod';

// Valores do dono ([DONO]) e endereços vêm só daqui (variáveis VITE_*), nunca espalhados no código.
const schema = z.object({
  VITE_MAAXIS_ISSUER: z.string().trim().optional(),
  VITE_MAAXIS_CLIENT_ID: z.string().trim().min(1).default('maaxis-conta'),
  VITE_CORE_API_URL: z.string().trim().default(''),
  VITE_APP_LINKS: z.string().trim().default(''),
  VITE_SUPPORT_WHATSAPP: z.string().trim().regex(/^\d{10,15}$/, 'Só dígitos, com DDI e DDD (ex.: 5562994069668).'),
});

export interface AppEnv {
  /** Emissor do login. Vazio no ambiente = `<mesma origem>/oidc` (produção). */
  issuer: string;
  clientId: string;
  /** Base da API do Core; '' = mesma origem. */
  apiUrl: string;
  supportWhatsapp: string;
  /** JSON bruto dos links dos apps (validado em config/apps.ts); vazio = padrões do ma-hub. */
  appLinks: string;
}

export function parseEnv(source: Record<string, string | boolean | undefined>, origin: string): AppEnv {
  const text: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(source)) text[key] = typeof value === 'string' ? value : undefined;
  const parsed = schema.safeParse(text);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Configuração inválida (.env): ${detail}`);
  }
  const e = parsed.data;
  return {
    issuer: e.VITE_MAAXIS_ISSUER ? e.VITE_MAAXIS_ISSUER : `${origin}/oidc`,
    clientId: e.VITE_MAAXIS_CLIENT_ID,
    apiUrl: e.VITE_CORE_API_URL.replace(/\/+$/, ''),
    supportWhatsapp: e.VITE_SUPPORT_WHATSAPP,
    appLinks: e.VITE_APP_LINKS,
  };
}

export const env: AppEnv = parseEnv(import.meta.env as Record<string, string | boolean | undefined>, window.location.origin);
