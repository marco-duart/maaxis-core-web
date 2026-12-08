import { describe, expect, it } from 'vitest';
import { addDays, defaultPeriod, periodDays, periodIssue, todayInBrasilia } from './period';

const NOW = new Date('2026-12-08T15:00:00Z'); // 12:00 em Brasília

describe('período das transações', () => {
  it('usa a data de Brasília (e não a de Greenwich)', () => {
    expect(todayInBrasilia(new Date('2026-12-08T02:30:00Z'))).toBe('2026-12-07');
    expect(todayInBrasilia(NOW)).toBe('2026-12-08');
  });

  it('soma dias atravessando mês e ano', () => {
    expect(addDays('2026-12-08', -29)).toBe('2026-11-09');
    expect(addDays('2026-01-02', -5)).toBe('2025-12-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('o padrão são os últimos 30 dias, contando hoje', () => {
    const { from, to } = defaultPeriod(NOW);
    expect(to).toBe('2026-12-08');
    expect(periodDays(from, to)).toBe(30);
  });

  it('aceita até 90 dias e recusa 91 (o Core também)', () => {
    expect(periodIssue('2026-09-10', '2026-12-08', NOW)).toBeNull(); // 90 dias contados
    expect(periodIssue('2026-09-09', '2026-12-08', NOW)).toBe('O período pode ter no máximo 90 dias.');
  });

  it('recusa datas vazias, fim antes do início e fim no futuro', () => {
    expect(periodIssue('', '2026-12-08', NOW)).toBe('Informe a data inicial e a final.');
    expect(periodIssue('2026-12-08', '2026-12-01', NOW)).toBe('A data inicial precisa ser antes da final.');
    expect(periodIssue('2026-12-01', '2026-12-09', NOW)).toBe('A data final não pode ser no futuro.');
    expect(periodIssue('2026-12-08', '2026-12-08', NOW)).toBeNull();
  });
});
