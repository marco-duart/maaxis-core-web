import { useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { css } from 'styled-system/css';
import { friendlyMessage } from '@/api/messages';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ConfirmDialog } from '@/design-system/ConfirmDialog';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { Field } from '@/design-system/Field';
import { Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { copyText } from '@/lib/clipboard';
import { formatDateTime } from '@/lib/format';
import { formatBRL } from '@/lib/money';
import { reportError } from '@/lib/report-error';
import { toast } from '@/stores/toast.store';
import { linkStatusLabel, linkStatusTone } from './labels';
import { NewLinkDialog } from './NewLinkDialog';
import { useCancelLink, usePaymentLinks, useRefundLink } from './queries';
import { linkWhatsappUrl } from './share';
import type { LinkStatus, PaymentLink } from './types';

const FILTERS: ReadonlyArray<{ value: LinkStatus | ''; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'ACTIVE', label: 'Aguardando' },
  { value: 'PAID', label: 'Pagos' },
  { value: 'EXPIRED', label: 'Expirados' },
  { value: 'CANCELED', label: 'Cancelados' },
  { value: 'REFUNDED', label: 'Devolvidos' },
];

const secondaryLink = css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '44px', px: '5', borderRadius: 'md', bg: 'surface.elevated', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', color: 'text', whiteSpace: 'nowrap', _hover: { borderColor: 'brand' } });

interface Props {
  orgId: string;
  orgName: string;
  /** O plano libera `payments.links`. */
  planAllows: boolean;
  /** Os recebimentos estão `ACTIVE` (senão criar link dá `PAYMENTS_NOT_ACTIVE`). */
  connected: boolean;
  /** Pode devolver dinheiro (dono e administrador). */
  canRefund: boolean;
  availableMethods: readonly string[];
  onNotActive: () => void;
}

/** "Links de pagamento": criar, copiar, compartilhar pelo WhatsApp, cancelar e devolver o dinheiro. */
export function LinksSection({ orgId, orgName, planAllows, connected, canRefund, availableMethods, onNotActive }: Props) {
  const [status, setStatus] = useState<LinkStatus | ''>('');
  const [creating, setCreating] = useState(false);
  const [canceling, setCanceling] = useState<PaymentLink | null>(null);
  const [refunding, setRefunding] = useState<PaymentLink | null>(null);
  const query = usePaymentLinks(orgId, status, planAllows);
  const cancel = useCancelLink(orgId);
  const refund = useRefundLink(orgId);
  const links = query.data?.pages.flatMap((p) => p.items) ?? [];

  if (!planAllows) {
    return (
      <section aria-labelledby="links" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <h2 id="links" className={css({ textStyle: 'h2' })}>
          Links de pagamento
        </h2>
        <PlanLimitCard orgName={orgName} announce={false} message="Links de pagamento fazem parte do Suporte Axis. Você manda o link e o cliente paga por Pix ou boleto." />
      </section>
    );
  }

  const copy = async (url: string) => ((await copyText(url)) ? toast.success('Link copiado.') : toast.error('Não deu para copiar. Abra o link e copie o endereço.'));

  const doCancel = async () => {
    if (!canceling) return;
    try {
      await cancel.mutateAsync(canceling.id);
      toast.success('Link cancelado. Ninguém mais consegue pagar por ele.');
    } catch (error) {
      reportError(error, { INVALID_STATE: 'Não deu para cancelar: o cliente acabou de pagar. Atualizamos a lista.', SERVICE_UNAVAILABLE: 'Não deu para cancelar agora. O link continua valendo. Tente de novo.' });
    } finally {
      setCanceling(null);
    }
  };

  const doRefund = async () => {
    if (!refunding) return;
    try {
      await refund.mutateAsync(refunding.id);
      toast.success('Devolução pedida. Ela pode levar alguns instantes para terminar.');
    } catch (error) {
      reportError(error, { INVALID_STATE: 'Este pagamento não pode ser devolvido agora. Atualizamos a lista.', SERVICE_UNAVAILABLE: 'Não deu para pedir a devolução agora. Tente de novo em alguns minutos.' });
    } finally {
      setRefunding(null);
    }
  };

  return (
    <section aria-labelledby="links" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <div className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3', flexWrap: 'wrap' })}>
        <h2 id="links" className={css({ textStyle: 'h2' })}>
          Links de pagamento
        </h2>
        <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
          <Button variant="secondary" onClick={() => void query.refetch()} loading={query.isRefetching}>
            <RefreshCw size={16} aria-hidden="true" />
            Atualizar
          </Button>
          <Button onClick={() => setCreating(true)} disabled={!connected}>
            <Plus size={18} aria-hidden="true" />
            Novo link
          </Button>
        </div>
      </div>

      {!connected && <Notice tone="info">Conecte o Mercado Pago (no bloco de cima) para criar links de pagamento.</Notice>}

      <div className={css({ maxW: '280px' })}>
        <Field label="Mostrar">
          <Select value={status} onChange={(e) => setStatus(e.target.value as LinkStatus | '')}>
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {query.isPending && <Spinner label="Carregando os links…" />}
      {query.isError && !query.data && <ErrorState message={friendlyMessage(query.error)} onRetry={() => void query.refetch()} />}
      {query.data && links.length === 0 && <EmptyState title="Nenhum link por aqui" description={status ? 'Não há links nesta situação.' : 'Crie um link, mande para o cliente e acompanhe o pagamento aqui.'} />}

      {links.length > 0 && (
        <ul aria-label="Links de pagamento" className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
          {links.map((link) => (
            <li key={link.id}>
              <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', py: '4' })}>
                <div className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' })}>
                  <div className={css({ minW: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
                    <p className={css({ textStyle: 'label', overflowWrap: 'anywhere' })}>{link.description}</p>
                    <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
                      {link.status === 'ACTIVE' && `Vale até ${formatDateTime(link.expiresAt)}`}
                      {link.status === 'PAID' && link.paidAt && `Pago em ${formatDateTime(link.paidAt)}`}
                      {link.status !== 'ACTIVE' && !(link.status === 'PAID' && link.paidAt) && `Criado em ${formatDateTime(link.createdAt)}`}
                    </p>
                  </div>
                  <div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2' })}>
                    <p className={css({ textStyle: 'label', fontSize: '17px' })}>{formatBRL(link.amountCents)}</p>
                    <Badge tone={linkStatusTone(link.status, link.refundPending)}>{linkStatusLabel(link.status, link.refundPending)}</Badge>
                  </div>
                </div>
                {(link.status === 'ACTIVE' || (link.status === 'PAID' && canRefund && !link.refundPending)) && (
                  <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                    {link.status === 'ACTIVE' && (
                      <>
                        <Button variant="secondary" onClick={() => void copy(link.url)} aria-label={`Copiar link de ${link.description}`}>
                          Copiar link
                        </Button>
                        <a href={linkWhatsappUrl(link, orgName)} target="_blank" rel="noopener noreferrer" className={secondaryLink} aria-label={`Compartilhar pelo WhatsApp o link de ${link.description}`}>
                          Compartilhar pelo WhatsApp
                        </a>
                        <Button variant="ghost" onClick={() => setCanceling(link)} aria-label={`Cancelar o link de ${link.description}`}>
                          Cancelar
                        </Button>
                      </>
                    )}
                    {link.status === 'PAID' && canRefund && !link.refundPending && (
                      <Button variant="ghost" onClick={() => setRefunding(link)} aria-label={`Devolver o dinheiro de ${link.description}`}>
                        Devolver o dinheiro
                      </Button>
                    )}
                  </div>
                )}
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

      <NewLinkDialog open={creating} onClose={() => setCreating(false)} orgId={orgId} orgName={orgName} availableMethods={availableMethods} onNotActive={onNotActive} />
      <ConfirmDialog
        open={canceling !== null}
        title="Cancelar este link?"
        description={canceling ? `Quem abrir o link de “${canceling.description}” não consegue mais pagar.` : undefined}
        confirmLabel="Cancelar o link"
        destructive
        loading={cancel.isPending}
        onConfirm={() => void doCancel()}
        onClose={() => setCanceling(null)}
      />
      <ConfirmDialog
        open={refunding !== null}
        title="Devolver o dinheiro?"
        description={refunding ? `O valor total (${formatBRL(refunding.amountCents)}) de “${refunding.description}” volta para quem pagou. Isto não pode ser desfeito.` : undefined}
        confirmLabel="Devolver o dinheiro"
        destructive
        loading={refund.isPending}
        onConfirm={() => void doRefund()}
        onClose={() => setRefunding(null)}
      />
    </section>
  );
}
