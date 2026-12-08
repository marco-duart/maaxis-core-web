/** Período das transações: datas `AAAA-MM-DD` no horário de Brasília, no máximo 90 dias (o Core recusa com 422 acima disso). */
export const MAX_PERIOD_DAYS = 90;
export const DEFAULT_PERIOD_DAYS = 30;

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });

/** Hoje em Brasília (`AAAA-MM-DD`). */
export const todayInBrasilia = (now: Date = new Date()): string => dayFormat.format(now);

const toUtcDay = (iso: string): number => {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Soma (ou tira, com número negativo) dias de uma data `AAAA-MM-DD`. */
export function addDays(iso: string, days: number): string {
  return new Date(toUtcDay(iso) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Quantos dias o período cobre, contando o primeiro e o último (`01/12` a `01/12` = 1 dia). */
export const periodDays = (from: string, to: string): number => Math.round((toUtcDay(to) - toUtcDay(from)) / 86_400_000) + 1;

/** Os últimos 30 dias, até hoje. */
export function defaultPeriod(now: Date = new Date()): { from: string; to: string } {
  const to = todayInBrasilia(now);
  return { from: addDays(to, -(DEFAULT_PERIOD_DAYS - 1)), to };
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Mensagem para a pessoa quando o período não vale (`null` = ok). */
export function periodIssue(from: string, to: string, now: Date = new Date()): string | null {
  if (!ISO_DAY.test(from) || !ISO_DAY.test(to)) return 'Informe a data inicial e a final.';
  if (to < from) return 'A data inicial precisa ser antes da final.';
  if (to > todayInBrasilia(now)) return 'A data final não pode ser no futuro.';
  if (periodDays(from, to) > MAX_PERIOD_DAYS) return `O período pode ter no máximo ${MAX_PERIOD_DAYS} dias.`;
  return null;
}
