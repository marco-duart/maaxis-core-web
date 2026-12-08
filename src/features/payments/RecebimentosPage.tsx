import { css } from 'styled-system/css';
import { friendlyMessage } from '@/api/messages';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { usePageTitle } from '@/lib/usePageTitle';
import { canRefund, canSeePayments, planAllowsLinks } from './access';
import { ConnectionCard } from './ConnectionCard';
import { LinksSection } from './LinksSection';
import { usePaymentsState } from './queries';
import { TransactionsSection } from './TransactionsSection';

/** `/empresas/:id/recebimentos` — conectar o Mercado Pago, ver as transações e criar links de pagamento (§5.5.1). Só dono, administrador e suporte. */
export function RecebimentosPage() {
  usePageTitle('Recebimentos');
  const item = useOrgItem();
  const { organization, membership } = item;
  const allowed = canSeePayments(membership.role);
  const state = usePaymentsState(organization.id, allowed);

  if (!allowed) return <EmptyState title="Você não tem acesso a esta área" description="Só o dono e os administradores veem os recebimentos da empresa. Peça a eles se precisar de algo." />;
  if (state.isPending) return <Spinner label="Carregando os recebimentos…" />;
  if (state.isError) {
    // FORBIDDEN: o papel mudou depois de a tela abrir
    return <ErrorState message={friendlyMessage(state.error, { SERVICE_UNAVAILABLE: 'Não foi possível carregar agora.' })} onRetry={() => void state.refetch()} />;
  }

  const data = state.data;
  const showLists = data.status === 'ACTIVE' || data.status === 'ERROR';
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '8' })}>
      <ConnectionCard orgId={organization.id} orgName={organization.name} state={data} fetching={state.isFetching} onRefresh={() => void state.refetch()} />
      {showLists && <TransactionsSection orgId={organization.id} />}
      {showLists && (
        <LinksSection
          orgId={organization.id}
          orgName={organization.name}
          planAllows={planAllowsLinks(item)}
          connected={data.status === 'ACTIVE'}
          canRefund={canRefund(membership.role)}
          availableMethods={data.methods}
          onNotActive={() => void state.refetch()}
        />
      )}
    </div>
  );
}
