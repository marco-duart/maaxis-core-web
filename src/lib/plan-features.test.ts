import { describe, expect, it } from 'vitest';
import type { components } from '@/api/schema';
import { featureGroups, formatFeatureValue, planName } from './plan-features';

type Features = components['schemas']['Entitlement']['features'];

const free: Features = {
  'org.max_members': 3, 'catalog.max_categories': 15, 'catalog.max_products': 30, 'catalog.stock': false,
  'dita.ai_mode': 'byok', 'dita.agent': false, 'dita.max_messages_month': 500, 'dita.max_staff': 1,
  'dita.reminders': false, 'dita.collections': false, 'dita.recurring_charges': false, 'dita.contracts': false, 'dita.payments': false,
  'mostra-ai.max_locations': 10, 'mostra-ai.max_tables': -1, 'mostra-ai.comanda': false, 'mostra-ai.appointments': true, 'mostra-ai.payments': false, 'payments.links': false,
  'profyla.max_open_processes': 1, 'profyla.talent_pool': false, 'profyla.export': false,
  'support.maaxis_access': false, 'support.priority': false,
};

describe('funções do plano em português', () => {
  it('traduz números, sim/não e o modo de IA', () => {
    expect(formatFeatureValue('org.max_members', 3)).toBe('3');
    expect(formatFeatureValue('dita.max_messages_month', 5000)).toBe('5.000');
    expect(formatFeatureValue('mostra-ai.max_tables', -1)).toBe('Sem limite');
    expect(formatFeatureValue('catalog.stock', true)).toBe('Incluído');
    expect(formatFeatureValue('catalog.stock', false)).toBe('Não incluído');
    expect(formatFeatureValue('dita.ai_mode', 'byok')).toBe('Com a sua própria chave');
  });

  it('agrupa por assunto na ordem dos rótulos', () => {
    const groups = featureGroups(free);
    expect(groups.map((g) => g.group)).toEqual(['Equipe', 'Catálogo', 'Dita', 'MostraAi', 'Recebimentos', 'Profyla', 'Suporte']);
    const dita = groups.find((g) => g.group === 'Dita');
    expect(dita?.rows.find((r) => r.key === 'dita.agent')).toMatchObject({ label: 'Atendimento automático no WhatsApp', included: false });
    expect(groups.find((g) => g.group === 'MostraAi')?.rows.find((r) => r.key === 'mostra-ai.max_tables')).toMatchObject({ value: 'Sem limite', included: true });
  });

  it('função nova do Core, sem rótulo, não aparece na tela', () => {
    const withUnknown = { ...free, 'nova.funcao': true } as unknown as Features;
    const keys = featureGroups(withUnknown).flatMap((g) => g.rows.map((r) => r.key));
    expect(keys).not.toContain('nova.funcao');
    expect(keys).toHaveLength(24);
  });

  it('nome do plano', () => {
    expect(planName('gratuito')).toBe('Gratuito');
    expect(planName('suporte-axis')).toBe('Suporte Axis');
    expect(planName('plano-novo')).toBe('Plano novo');
  });
});
