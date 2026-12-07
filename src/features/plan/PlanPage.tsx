import { useQuery } from '@tanstack/react-query';
import { Check, Minus } from 'lucide-react';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { suporteAxis } from '@/content/suporte-axis';
import { supportWhatsappUrl } from '@/features/portal/support-link';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { formatDate } from '@/lib/format';
import { featureGroups, planName } from '@/lib/plan-features';
import { usePageTitle } from '@/lib/usePageTitle';

/** `/empresas/:id/plano` — plano atual, validade, o que está liberado e como contratar o Suporte Axis (§5.5). */
export function PlanPage() {
  usePageTitle('Plano');
  const { organization, entitlement } = useOrgItem();
  const query = useQuery({
    queryKey: ['org', organization.id, 'entitlement'],
    queryFn: () => unwrap(api.GET('/api/v1/orgs/{id}/entitlement', { params: { path: { id: organization.id } } })),
    ...(entitlement ? { initialData: entitlement } : {}),
  });

  if (query.isPending) return <Spinner label="Carregando o plano…" />;
  if (query.isError) return <ErrorState message={friendlyMessage(query.error)} onRetry={() => void query.refetch()} />;

  const plan = query.data;
  const free = plan.effectivePlan === 'gratuito';
  const groups = featureGroups(plan.features);

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '6' })}>
      <Card className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
        <h2 className={css({ textStyle: 'h2' })}>Plano {planName(plan.effectivePlan)}</h2>
        <p className={css({ textStyle: 'body', color: 'text.muted' })}>{plan.validUntil ? `Vale até ${formatDate(plan.validUntil)}.` : free ? 'O plano gratuito não tem prazo para acabar.' : 'Sem data para acabar.'}</p>
      </Card>

      <section aria-labelledby="liberado" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <h2 id="liberado" className={css({ textStyle: 'h2' })}>
          O que está liberado
        </h2>
        {groups.map((g) => (
          <Card key={g.group}>
            <h3 className={css({ textStyle: 'h3', mb: '2' })}>{g.group}</h3>
            <ul className={css({ listStyle: 'none', p: 0, m: 0 })}>
              {g.rows.map((row) => (
                <li key={row.key} className={css({ display: 'flex', justifyContent: 'space-between', gap: '4', alignItems: 'center', minH: '44px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: 'border', '&:last-child': { borderBottomWidth: 0 } })}>
                  <span>{row.label}</span>
                  <span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', fontWeight: '600', color: row.included ? 'text' : 'text.muted', textAlign: 'right' })}>
                    {row.included ? <Check size={16} aria-hidden="true" className={css({ color: 'success', flexShrink: 0 })} /> : <Minus size={16} aria-hidden="true" className={css({ flexShrink: 0 })} />}
                    {row.value}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      {free && (
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', borderColor: 'brand' })}>
          <h2 className={css({ textStyle: 'h2' })}>{suporteAxis.title}</h2>
          {suporteAxis.paragraphs.map((p) => (
            <p key={p} className={css({ textStyle: 'body', color: 'text.muted' })}>
              {p}
            </p>
          ))}
          <a href={supportWhatsappUrl(organization.name)} target="_blank" rel="noopener noreferrer" className={css({ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minH: '48px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } })}>
            {suporteAxis.cta}
          </a>
        </Card>
      )}
    </div>
  );
}
