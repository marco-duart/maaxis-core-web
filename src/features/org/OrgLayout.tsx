import { Link, Outlet, useParams } from 'react-router';
import { css } from 'styled-system/css';
import { Badge } from '@/design-system/Badge';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { NavTabs, type NavItem } from '@/design-system/NavTabs';
import { PageHeader } from '@/design-system/PageHeader';
import { Spinner } from '@/design-system/Spinner';
import { friendlyMessage } from '@/api/messages';
import { planName } from '@/lib/plan-features';
import { canManage, roleLabel } from '@/lib/roles';
import { usePageTitle } from '@/lib/usePageTitle';
import { canSeePayments, paymentsNeedsSupport } from '@/features/payments/access';
import { useMyOrgs } from '@/features/portal/queries';

/** `/empresas/:id` — cabeçalho da empresa e as abas que o papel da pessoa pode ver (§3.1). */
export function OrgLayout() {
  const { id = '' } = useParams();
  const orgs = useMyOrgs();
  const item = orgs.data?.find((i) => i.organization.id === id);
  usePageTitle(item?.organization.name ?? 'Empresa');

  if (orgs.isPending) return <Spinner label="Abrindo a empresa…" />;
  if (orgs.isError) return <ErrorState message={friendlyMessage(orgs.error)} onRetry={() => void orgs.refetch()} />;
  if (!item) {
    return (
      <EmptyState
        headingLevel={1}
        title="Empresa não encontrada"
        description="Ela não existe ou você não faz parte dela."
        action={
          <Link to="/" className={css({ display: 'inline-flex', alignItems: 'center', minH: '44px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600' })}>
            Voltar para o início
          </Link>
        }
      />
    );
  }

  const base = `/empresas/${id}`;
  const manager = canManage(item.membership.role);
  const tabs: NavItem[] = [
    { to: base, label: 'Empresa', end: true },
    ...(manager ? [{ to: `${base}/equipe`, label: 'Equipe' }] : []),
    { to: `${base}/aplicativos`, label: 'Aplicativos' },
    ...(canSeePayments(item.membership.role) ? [{ to: `${base}/recebimentos`, label: 'Recebimentos', ...(paymentsNeedsSupport(item) ? { badge: 'Suporte Axis' } : {}) }] : []),
    { to: `${base}/plano`, label: 'Plano' },
    ...(manager ? [{ to: `${base}/suporte`, label: 'Suporte' }] : []),
  ];
  const plan = item.entitlement?.effectivePlan ?? 'gratuito';

  return (
    <>
      <PageHeader
        title={item.organization.name}
        subtitle={
          <span className={css({ display: 'inline-flex', gap: '2', flexWrap: 'wrap' })}>
            <Badge tone="brand">{roleLabel(item.membership.role)}</Badge>
            <Badge tone={plan === 'gratuito' ? 'neutral' : 'success'}>{planName(plan)}</Badge>
          </span>
        }
      />
      <NavTabs items={tabs} label={`Menu da empresa ${item.organization.name}`} />
      <Outlet context={item} />
    </>
  );
}
