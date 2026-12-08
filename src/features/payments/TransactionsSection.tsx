import { useMemo, useState, type FormEvent } from 'react';
import { RefreshCw } from 'lucide-react';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { Field } from '@/design-system/Field';
import { Input, Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { formatDateTime } from '@/lib/format';
import { formatBRL } from '@/lib/money';
import { methodLabel, ORIGIN_LABEL, ORIGIN_OPTIONS, STATUS_GROUPS, transactionStatusLabel, transactionStatusTone } from './labels';
import { defaultPeriod, periodIssue, todayInBrasilia } from './period';
import { useTransactions, type TransactionFilters } from './queries';
import type { Origin } from './types';

interface Draft {
  origin: Origin | '';
  statusGroup: string;
  from: string;
  to: string;
}

const toFilters = (d: Draft): TransactionFilters => {
  const statuses = STATUS_GROUPS.find((g) => g.value === d.statusGroup)?.statuses ?? '';
  return { from: d.from, to: d.to, ...(d.origin ? { origin: d.origin } : {}), ...(statuses ? { status: statuses } : {}) };
};

/** "Transações": totais do período, filtros (origem, situação, período de até 90 dias) e a lista com "Carregar mais". Nunca mostra quem pagou. */
export function TransactionsSection({ orgId }: { orgId: string }) {
  const initial = useMemo<Draft>(() => ({ origin: '', statusGroup: '', ...defaultPeriod() }), []);
  const [draft, setDraft] = useState<Draft>(initial);
  const [applied, setApplied] = useState<Draft>(initial);
  const [periodError, setPeriodError] = useState<string | null>(null);
  const query = useTransactions(orgId, toFilters(applied), true);

  const apply = (event: FormEvent) => {
    event.preventDefault();
    const issue = periodIssue(draft.from, draft.to);
    setPeriodError(issue);
    if (!issue) setApplied(draft);
  };

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const totals = query.data?.pages[0]?.totals ?? null;
  const serverPeriodIssue = query.error instanceof ApiError && query.error.code === 'VALIDATION_ERROR' ? (query.error.fieldErrors()['from'] ?? query.error.fieldErrors()['to'] ?? null) : null;
  const loadingFirst = query.isPending;
  const today = todayInBrasilia();

  return (
    <section aria-labelledby="transacoes" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <div className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3', flexWrap: 'wrap' })}>
        <h2 id="transacoes" className={css({ textStyle: 'h2' })}>
          Transações
        </h2>
        <Button variant="secondary" onClick={() => void query.refetch()} loading={query.isRefetching}>
          <RefreshCw size={16} aria-hidden="true" />
          Atualizar
        </Button>
      </div>

      <Card>
        <form onSubmit={apply} noValidate aria-label="Filtrar transações" className={css({ display: 'grid', gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: '4', alignItems: 'start' })}>
          <Field label="De onde veio">
            <Select value={draft.origin} onChange={(e) => setDraft({ ...draft, origin: e.target.value as Draft['origin'] })}>
              {ORIGIN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Situação">
            <Select value={draft.statusGroup} onChange={(e) => setDraft({ ...draft, statusGroup: e.target.value })}>
              {STATUS_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="De (data)">
            <Input type="date" value={draft.from} max={today} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
          </Field>
          <Field label="Até (data)">
            <Input type="date" value={draft.to} max={today} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </Field>
          <div className={css({ gridColumn: '1 / -1', display: 'flex', gap: '3', alignItems: 'center', flexWrap: 'wrap' })}>
            <Button type="submit">Filtrar</Button>
            <span className={css({ textStyle: 'bodySm', color: 'text.muted' })}>O período pode ter no máximo 90 dias.</span>
          </div>
          {(periodError ?? serverPeriodIssue) && (
            <div className={css({ gridColumn: '1 / -1' })}>
              <Notice tone="danger">{periodError ?? serverPeriodIssue}</Notice>
            </div>
          )}
        </form>
      </Card>

      {loadingFirst && <Spinner label="Carregando as transações…" />}
      {query.isError && !query.data && !serverPeriodIssue && <ErrorState message={friendlyMessage(query.error, { SERVICE_UNAVAILABLE: 'Não foi possível carregar agora.' })} onRetry={() => void query.refetch()} />}

      {query.data && (
        <div aria-busy={query.isPlaceholderData || undefined} className={css({ display: 'flex', flexDirection: 'column', gap: '4', opacity: query.isPlaceholderData ? 0.6 : 1 })}>
          {totals && (
            <>
              <dl className={css({ display: 'grid', gridTemplateColumns: { base: '1fr', sm: 'repeat(3, 1fr)' }, gap: '3', m: 0 })}>
                <Total label="Recebido" value={totals.receivedCents} tone="success" />
                <Total label="Aguardando pagamento" value={totals.pendingCents} tone="warning" />
                <Total label="Devolvido" value={totals.refundedCents} />
              </dl>
              {!totals.complete && (
                <Notice tone="info">
                  <strong>Totais parciais.</strong> O período tem muitas transações e somamos só uma parte delas. Escolha um período menor para ver o total completo.
                </Notice>
              )}
            </>
          )}

          {items.length === 0 ? (
            <EmptyState title="Nenhum pagamento por aqui ainda" description="Quando alguém pagar pelo Dita, pelo MostraAi ou por um link de pagamento, aparece aqui." />
          ) : (
            <ul aria-label="Lista de transações" className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
              {items.map((t) => (
                <li key={t.id}>
                  <Card className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', py: '4' })}>
                    <div className={css({ minW: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
                      <p className={css({ textStyle: 'label' })}>
                        {ORIGIN_LABEL[t.origin]} · {methodLabel(t.method)}
                      </p>
                      {t.description && <p className={css({ textStyle: 'body', overflowWrap: 'anywhere' })}>{t.description}</p>}
                      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>{t.paidAt ? `Pago em ${formatDateTime(t.paidAt)}` : `Criado em ${formatDateTime(t.createdAt)}`}</p>
                    </div>
                    <div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2' })}>
                      <p className={css({ textStyle: 'label', fontSize: '17px' })}>{formatBRL(t.amountCents)}</p>
                      <Badge tone={transactionStatusTone(t.status)}>{transactionStatusLabel(t.status)}</Badge>
                      {t.refundedAmountCents > 0 && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Devolvido: {formatBRL(t.refundedAmountCents)}</p>}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}

          {query.hasNextPage && (
            <div className={css({ textAlign: 'center' })}>
              <Button variant="secondary" onClick={() => void query.fetchNextPage()} loading={query.isFetchingNextPage}>
                Carregar mais
              </Button>
            </div>
          )}
          {query.isFetchNextPageError && <ErrorState message={friendlyMessage(query.error, { SERVICE_UNAVAILABLE: 'Não foi possível carregar agora.' })} onRetry={() => void query.fetchNextPage()} />}
        </div>
      )}
    </section>
  );
}

function Total({ label, value, tone }: { label: string; value: number; tone?: 'success' | 'warning' }) {
  return (
    <Card className={css({ py: '4', display: 'flex', flexDirection: 'column', gap: '1' })}>
      <dt className={css({ textStyle: 'bodySm', color: 'text.muted' })}>{label}</dt>
      <dd className={css({ textStyle: 'h2', m: 0, color: tone ? tone : 'text' })}>{formatBRL(value)}</dd>
    </Card>
  );
}
