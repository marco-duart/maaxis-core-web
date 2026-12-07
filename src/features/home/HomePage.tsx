import { Link } from 'react-router';
import { css } from 'styled-system/css';
import { friendlyMessage } from '@/api/messages';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { PageHeader } from '@/design-system/PageHeader';
import { Spinner } from '@/design-system/Spinner';
import { VerifyEmailBanner } from '@/features/portal/VerifyEmailBanner';
import { useMe, useMyOrgs } from '@/features/portal/queries';
import { usePageTitle } from '@/lib/usePageTitle';
import { AppCards } from './AppCards';
import { OrgList } from './OrgList';
import { OrgTermsCard } from './OrgTermsCard';

const section = css({ display: 'flex', flexDirection: 'column', gap: '4', mt: '8' });

/** `/` — meus aplicativos e minhas empresas. */
export function HomePage() {
  usePageTitle('Início');
  const me = useMe();
  const orgs = useMyOrgs();

  if (me.isPending || orgs.isPending) return <Spinner label="Carregando a sua conta…" />;
  if (me.isError) return <ErrorState message={friendlyMessage(me.error)} onRetry={() => void me.refetch()} />;
  if (orgs.isError) return <ErrorState message={friendlyMessage(orgs.error)} onRetry={() => void orgs.refetch()} />;

  const items = orgs.data;
  const pendingTerms = items.filter((i) => i.membership.role === 'OWNER' && !i.orgTermsAccepted);

  return (
    <>
      <PageHeader title={`Olá, ${me.data.name.split(' ')[0] ?? me.data.name}`} subtitle="Aqui ficam os seus aplicativos e as suas empresas." />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {!me.data.emailVerified && <VerifyEmailBanner email={me.data.email} />}
        {pendingTerms.map((i) => (
          <OrgTermsCard key={i.organization.id} orgId={i.organization.id} orgName={i.organization.name} />
        ))}
      </div>

      <section aria-labelledby="apps" className={section}>
        <h2 id="apps" className={css({ textStyle: 'h2' })}>
          Meus aplicativos
        </h2>
        <AppCards orgs={items} />
      </section>

      <section aria-labelledby="empresas" className={section}>
        <h2 id="empresas" className={css({ textStyle: 'h2' })}>
          Minhas empresas
        </h2>
        {items.length > 0 ? (
          <OrgList orgs={items} />
        ) : (
          <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
            <h3 className={css({ textStyle: 'h3' })}>Cadastre o seu negócio</h3>
            <p className={css({ textStyle: 'body', color: 'text.muted' })}>Você só precisa disso se tem um negócio. Para usar o Rasttro ou pedir no MostraAi, não precisa cadastrar nada.</p>
            <Link to="/empresas/nova" className={css({ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minH: '48px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } })}>
              Cadastrar o meu negócio
            </Link>
          </Card>
        )}
        {items.length > 0 && (
          <Link to="/empresas/nova" className={css({ alignSelf: 'flex-start', textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600', minH: '44px', display: 'inline-flex', alignItems: 'center' })}>
            Cadastrar outro negócio
          </Link>
        )}
      </section>
    </>
  );
}
