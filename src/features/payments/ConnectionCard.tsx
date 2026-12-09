import { useState } from 'react';
import { MessageCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { css } from 'styled-system/css';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ConfirmDialog } from '@/design-system/ConfirmDialog';
import { Notice } from '@/design-system/Notice';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { supportPaymentsWhatsappUrl } from '@/features/portal/support-link';
import { copyText } from '@/lib/clipboard';
import { formatDateTime } from '@/lib/format';
import { reportError } from '@/lib/report-error';
import { toast } from '@/stores/toast.store';
import { ConnectForm } from './ConnectForm';
import { methodLabel } from './labels';
import { useDisconnectPayments } from './queries';
import type { PaymentsState } from './types';

const whatsappButton = css({ display: 'inline-flex', alignItems: 'center', gap: '2', minH: '44px', px: '5', borderRadius: 'md', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', bg: 'surface.elevated', color: 'text', fontWeight: '600', _hover: { borderColor: 'brand' } });

interface Props {
  orgId: string;
  orgName: string;
  state: PaymentsState;
  fetching: boolean;
  onRefresh: () => void;
}

/** Na primeira conexão o Core ainda não informou o endereço dos avisos, mas o Mercado Pago pode exigir a assinatura já nessa primeira vez. */
const asksWebhookSecret = (state: PaymentsState): boolean => state.status === 'NOT_CONFIGURED' || state.webhook !== null;

/** Bloco "Conectar Mercado Pago": um texto e um botão para cada situação da conexão (§5.5.1). */
export function ConnectionCard({ orgId, orgName, state, fetching, onRefresh }: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const disconnect = useDisconnectPayments(orgId);
  const needsDocument = state.pending.includes('ORGANIZATION_DOCUMENT');
  const needsPlan = state.pending.includes('ENTITLEMENT');
  const connected = state.status === 'ACTIVE';

  const doDisconnect = async () => {
    try {
      await disconnect.mutateAsync();
      toast.success('Mercado Pago desconectado. Os links que estavam valendo foram cancelados.');
    } catch (error) {
      reportError(error, { SERVICE_UNAVAILABLE: 'Não deu para desconectar agora. Tente de novo em alguns minutos.' });
    } finally {
      setConfirmDisconnect(false);
    }
  };

  const copyUrl = async (url: string) => (await copyText(url)) ? toast.success('Endereço copiado.') : toast.error('Não deu para copiar. Selecione o endereço e copie.');

  return (
    <section aria-labelledby="conexao" className={css({ display: 'flex', flexDirection: 'column', gap: '4', scrollMarginTop: '16px' })}>
      <div className={css({ display: 'flex', alignItems: 'center', gap: '3', flexWrap: 'wrap' })}>
        <h2 id="conexao" className={css({ textStyle: 'h2' })}>
          Receber dos seus clientes
        </h2>
        {state.status === 'ACTIVE' && <Badge tone="success">Conectado</Badge>}
        {state.status === 'PENDING' && <Badge tone="warning">Conectando</Badge>}
        {state.status === 'ERROR' && <Badge tone="danger">Com problema</Badge>}
        {state.status === 'NOT_CONFIGURED' && <Badge>Não conectado</Badge>}
      </div>

      <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <p className={css({ textStyle: 'body' })}>
          O dinheiro cai direto na conta do Mercado Pago da sua empresa. A Maaxis não toca no dinheiro e não guarda a sua senha do Mercado Pago.
        </p>

        {state.status === 'NOT_CONFIGURED' && (
          <>
            {needsDocument && (
              <Notice tone="info">
                Antes de conectar, a empresa precisa ter o CPF ou CNPJ cadastrado.{' '}
                <Link to={`/empresas/${orgId}`} className={css({ textDecoration: 'underline', fontWeight: '600' })}>
                  Preencher o CPF ou CNPJ da empresa
                </Link>
              </Notice>
            )}
            {needsPlan && <PlanLimitCard orgName={orgName} announce={false} message="Disponível com o Suporte Axis" />}
            {state.canConnect && !formOpen && (
              <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                <Button onClick={() => setFormOpen(true)}>Conectar Mercado Pago</Button>
                <HelpLink orgName={orgName} />
              </div>
            )}
            {state.canConnect && formOpen && (
              <>
                <HowToFind orgName={orgName} />
                <ConnectForm orgId={orgId} orgName={orgName} askWebhookSecret={asksWebhookSecret(state)} onDone={() => setFormOpen(false)} onCancel={() => setFormOpen(false)} />
              </>
            )}
            {!state.canConnect && !needsPlan && !needsDocument && <HelpLink orgName={orgName} />}
          </>
        )}

        {state.status === 'PENDING' && (
          <>
            <div role="status" className={css({ textStyle: 'body', color: 'text.muted' })}>
              Estamos conectando o Mercado Pago. Isto leva alguns instantes.
            </div>
            <div>
              <Button variant="secondary" onClick={onRefresh} loading={fetching}>
                <RefreshCw size={16} aria-hidden="true" />
                Atualizar
              </Button>
            </div>
          </>
        )}

        {connected && (
          <>
            <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
              <p className={css({ textStyle: 'body' })}>
                Você pode receber por: {state.methods.length > 0 ? state.methods.map(methodLabel).join(', ') : 'Pix e boleto'}.
              </p>
              {state.lastValidatedAt && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Conferido pela última vez em {formatDateTime(state.lastValidatedAt)}.</p>}
              {state.lastError && <Notice tone="info">O último envio de chaves novas não foi aceito: {state.lastError} A conexão anterior continua valendo.</Notice>}
            </div>
            {!formOpen && (
              <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                {state.canConnect && (
                  <Button variant="secondary" onClick={() => setFormOpen(true)}>
                    Trocar as chaves
                  </Button>
                )}
                <Button variant="ghost" onClick={() => setConfirmDisconnect(true)}>
                  Desconectar
                </Button>
              </div>
            )}
            {formOpen && <ConnectForm orgId={orgId} orgName={orgName} askWebhookSecret={asksWebhookSecret(state)} onDone={() => setFormOpen(false)} onCancel={() => setFormOpen(false)} />}
          </>
        )}

        {state.status === 'ERROR' && (
          <>
            <Notice tone="danger">Não conseguimos conectar o Mercado Pago.{state.lastError ? ` ${state.lastError}` : ''} Confira as chaves e tente de novo.</Notice>
            {!formOpen && (
              <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                {state.canConnect && <Button onClick={() => setFormOpen(true)}>Conectar de novo</Button>}
                <Button variant="ghost" onClick={() => setConfirmDisconnect(true)}>
                  Desconectar
                </Button>
                <HelpLink orgName={orgName} />
              </div>
            )}
            {formOpen && (
              <>
                <HowToFind orgName={orgName} />
                <ConnectForm orgId={orgId} orgName={orgName} askWebhookSecret={asksWebhookSecret(state)} onDone={() => setFormOpen(false)} onCancel={() => setFormOpen(false)} />
              </>
            )}
          </>
        )}

        {state.webhook && state.status !== 'NOT_CONFIGURED' && (
          <div className={css({ display: 'flex', flexDirection: 'column', gap: '2', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: 'border', pt: '4' })}>
            <h3 className={css({ textStyle: 'h3' })}>Avisos do Mercado Pago</h3>
            {state.webhook.instructions && <p className={css({ textStyle: 'bodySm', color: 'text.muted', whiteSpace: 'pre-line' })}>{state.webhook.instructions}</p>}
            {state.webhook.url && (
              <div className={css({ display: 'flex', gap: '2', alignItems: 'center', flexWrap: 'wrap' })}>
                <code className={css({ fontFamily: 'mono', fontSize: '13px', overflowWrap: 'anywhere', flex: '1', minW: '200px' })}>{state.webhook.url}</code>
                <Button variant="secondary" onClick={() => void copyUrl(state.webhook?.url ?? '')} aria-label="Copiar o endereço de avisos">
                  Copiar endereço
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={confirmDisconnect}
        title="Desconectar o Mercado Pago?"
        description="Você deixa de receber pelo portal e os links de pagamento que estão valendo serão cancelados. O histórico de pagamentos fica guardado."
        confirmLabel="Desconectar"
        destructive
        loading={disconnect.isPending}
        onConfirm={() => void doDisconnect()}
        onClose={() => setConfirmDisconnect(false)}
      />
    </section>
  );
}

function HelpLink({ orgName }: { orgName: string }) {
  return (
    <a href={supportPaymentsWhatsappUrl(orgName)} target="_blank" rel="noopener noreferrer" className={whatsappButton}>
      <MessageCircle size={18} aria-hidden="true" />
      Peça ajuda pelo WhatsApp
    </a>
  );
}

function HowToFind({ orgName }: { orgName: string }) {
  return (
    <details className={css({ textStyle: 'body' })}>
      <summary className={css({ cursor: 'pointer', fontWeight: '600', minH: '44px', display: 'flex', alignItems: 'center' })}>Onde acho as chaves do Mercado Pago?</summary>
      <ol className={css({ pl: '5', mt: '2', display: 'flex', flexDirection: 'column', gap: '2', color: 'text.muted' })}>
        <li>Entre na sua conta do Mercado Pago pelo computador, no site para quem desenvolve (mercadopago.com.br/developers).</li>
        <li>Abra “Suas integrações”, escolha a sua aplicação (ou crie uma) e entre em “Credenciais de produção”.</li>
        <li>Copie a chave de acesso (“Access Token”) e a chave pública (“Public Key”) e cole nos campos abaixo.</li>
      </ol>
      <p className={css({ mt: '3', mb: '2', color: 'text.muted' })}>Prefere deixar com a gente? É o caso mais comum: a equipe do Suporte Axis conecta para você.</p>
      <HelpLink orgName={orgName} />
    </details>
  );
}
