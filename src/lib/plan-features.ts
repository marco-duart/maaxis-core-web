import type { components } from '@/api/schema';

type Features = components['schemas']['Entitlement']['features'];
type Value = Features[keyof Features];

/**
 * Rótulos em português das funções do plano. Chave que não está aqui NÃO aparece na tela (o Core pode ganhar funções novas
 * antes de o portal saber explicá-las para o comerciante).
 */
const LABELS: Record<string, { group: string; label: string }> = {
  'org.max_members': { group: 'Equipe', label: 'Pessoas na equipe' },
  'catalog.max_categories': { group: 'Catálogo', label: 'Categorias' },
  'catalog.max_products': { group: 'Catálogo', label: 'Produtos' },
  'catalog.stock': { group: 'Catálogo', label: 'Controle de estoque' },
  'dita.ai_mode': { group: 'Dita', label: 'Inteligência artificial' },
  'dita.agent': { group: 'Dita', label: 'Atendimento automático no WhatsApp' },
  'dita.max_messages_month': { group: 'Dita', label: 'Mensagens por mês' },
  'dita.max_staff': { group: 'Dita', label: 'Atendentes' },
  'dita.reminders': { group: 'Dita', label: 'Lembretes' },
  'dita.collections': { group: 'Dita', label: 'Cobranças' },
  'dita.recurring_charges': { group: 'Dita', label: 'Cobranças que se repetem' },
  'dita.contracts': { group: 'Dita', label: 'Contratos' },
  'dita.payments': { group: 'Dita', label: 'Receber pagamentos' },
  'mostra-ai.max_locations': { group: 'MostraAi', label: 'Locais' },
  'mostra-ai.max_tables': { group: 'MostraAi', label: 'Mesas' },
  'mostra-ai.comanda': { group: 'MostraAi', label: 'Comanda digital' },
  'mostra-ai.appointments': { group: 'MostraAi', label: 'Agenda de serviços' },
  'mostra-ai.payments': { group: 'MostraAi', label: 'Receber pagamentos' },
  'payments.links': { group: 'Recebimentos', label: 'Links de pagamento' },
  'profyla.max_open_processes': { group: 'Profyla', label: 'Processos seletivos abertos' },
  'profyla.talent_pool': { group: 'Profyla', label: 'Banco de talentos' },
  'profyla.export': { group: 'Profyla', label: 'Exportar dados' },
  'support.maaxis_access': { group: 'Suporte', label: 'A equipe Maaxis pode entrar para ajudar' },
  'support.priority': { group: 'Suporte', label: 'Atendimento prioritário' },
};

const AI_MODE: Record<string, string> = { none: 'Sem inteligência artificial', byok: 'Com a sua própria chave', maaxis: 'Inteligência artificial da Maaxis' };

/** Valor em palavras: `-1` é "Sem limite", verdadeiro/falso vira "Incluído"/"Não incluído". */
export function formatFeatureValue(key: string, value: Value): string {
  if (typeof value === 'boolean') return value ? 'Incluído' : 'Não incluído';
  if (typeof value === 'number') return value === -1 ? 'Sem limite' : value.toLocaleString('pt-BR');
  if (key === 'dita.ai_mode') return AI_MODE[value] ?? value;
  return value;
}

export interface FeatureRow {
  key: string;
  label: string;
  value: string;
  included: boolean;
}
export interface FeatureGroup {
  group: string;
  rows: FeatureRow[];
}

/** Agrupa as funções do plano por assunto, na ordem dos rótulos, ignorando as que não têm rótulo. */
export function featureGroups(features: Features): FeatureGroup[] {
  const groups = new Map<string, FeatureRow[]>();
  for (const [key, meta] of Object.entries(LABELS)) {
    if (!(key in features)) continue;
    const value = features[key as keyof Features];
    const row: FeatureRow = { key, label: meta.label, value: formatFeatureValue(key, value), included: value !== false && value !== 0 && value !== 'none' };
    groups.set(meta.group, [...(groups.get(meta.group) ?? []), row]);
  }
  return [...groups.entries()].map(([group, rows]) => ({ group, rows }));
}

const PLAN_NAMES: Record<string, string> = { gratuito: 'Gratuito', 'suporte-axis': 'Suporte Axis' };
export const planName = (key: string): string => PLAN_NAMES[key] ?? key.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
