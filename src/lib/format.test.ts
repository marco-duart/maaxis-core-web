import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatDuration } from './format';

describe('datas e durações', () => {
  it('data e hora no horário de Brasília', () => {
    expect(formatDate('2026-12-14T15:00:00Z')).toBe('14/12/2026');
    expect(formatDateTime('2026-12-14T15:00:00Z')).toBe('14/12/2026 12:00');
    expect(formatDateTime('lixo')).toBe('lixo');
  });

  it('duração em palavras', () => {
    expect(formatDuration('2026-12-14T15:00:00Z', '2026-12-14T16:30:00Z')).toBe('1 h 30 min');
    expect(formatDuration('2026-12-14T15:00:00Z', '2026-12-14T19:00:00Z')).toBe('4 h');
    expect(formatDuration('2026-12-14T15:00:00Z', '2026-12-14T15:45:00Z')).toBe('45 min');
    expect(formatDuration('2026-12-14T15:00:00Z', '2026-12-14T15:00:10Z')).toBe('menos de 1 min');
  });
});
