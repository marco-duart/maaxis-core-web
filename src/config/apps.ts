import { z } from 'zod';

/** Os aplicativos da Maaxis que aparecem no Início. Ícones copiados do site ma-hub (public/img/apps). */
export type AppKey = 'dita' | 'mostra-ai' | 'profyla' | 'rasttro';
/** Aplicativos que a empresa liga e desliga no portal (o Rasttro não: o clube vive no próprio Rasttro). */
export type OrgAppKey = Exclude<AppKey, 'rasttro'>;
export const ORG_APP_KEYS = ['dita', 'mostra-ai', 'profyla'] as const satisfies readonly OrgAppKey[];

export interface AppInfo {
  key: AppKey;
  name: string;
  blurb: string;
  icon: string;
  webUrl: string;
  playUrl: string;
  /** Papel de quem recebe acesso a este app pela equipe (valor de `appRoles` no Core) e como aparece na tela. */
  access?: { role: string; label: string };
}

const play = (id: string): string => `https://play.google.com/store/apps/details?id=${id}`;

// Endereços e pacotes: os mesmos do ma-hub (src/site.ts). Podem ser trocados pelo VITE_APP_LINKS, sem mexer no código.
const DEFAULTS: readonly AppInfo[] = [
  { key: 'dita', name: 'Dita', blurb: 'Atende seus clientes no WhatsApp e acompanha as cobranças.', icon: '/img/apps/dita.webp', webUrl: 'https://www.dita.app.br', playUrl: play('com.dita_mobile.app'), access: { role: 'staff', label: 'atendente' } },
  { key: 'mostra-ai', name: 'MostraAi', blurb: 'Cardápio e agenda no QR Code, com mesas e comanda.', icon: '/img/apps/mostra-ai.webp', webUrl: 'https://mostraai.app.br', playUrl: play('com.mostraai.app'), access: { role: 'partner', label: 'garçom' } },
  { key: 'profyla', name: 'Profyla', blurb: 'Recrutamento: currículos, testes e etapas da seleção.', icon: '/img/apps/profyla.webp', webUrl: 'https://profyla.app.br', playUrl: play('com.profyla.app'), access: { role: 'recruiter', label: 'recrutador' } },
  { key: 'rasttro', name: 'Rasttro', blurb: 'Gestão do motoclube: membros, mensalidades e eventos.', icon: '/img/apps/rasttro.webp', webUrl: 'https://www.rasttro.app.br', playUrl: play('com.rasttro.app') },
];

const linksSchema = z.partialRecord(z.enum(['dita', 'mostra-ai', 'profyla', 'rasttro']), z.object({ web: z.url().optional(), play: z.url().optional() }));

/** Lê o VITE_APP_LINKS (JSON `{ "dita": { "web": "…", "play": "…" } }`) por cima dos padrões. Vazio = só os padrões. */
export function buildApps(rawLinks: string): AppInfo[] {
  if (rawLinks.trim() === '') return DEFAULTS.map((a) => ({ ...a }));
  let json: unknown;
  try {
    json = JSON.parse(rawLinks);
  } catch {
    throw new Error('Configuração inválida (.env): VITE_APP_LINKS não é um JSON.');
  }
  const parsed = linksSchema.safeParse(json);
  if (!parsed.success) throw new Error(`Configuração inválida (.env): VITE_APP_LINKS: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  return DEFAULTS.map((a) => ({ ...a, webUrl: parsed.data[a.key]?.web ?? a.webUrl, playUrl: parsed.data[a.key]?.play ?? a.playUrl }));
}
