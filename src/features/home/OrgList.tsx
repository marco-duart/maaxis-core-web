import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { css } from 'styled-system/css';
import { Badge } from '@/design-system/Badge';
import { Card } from '@/design-system/Card';
import { planName } from '@/lib/plan-features';
import { roleLabel } from '@/lib/roles';
import type { OrgItem } from '@/features/portal/useOrgItem';

export function OrgList({ orgs }: { orgs: readonly OrgItem[] }) {
  return (
    <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
      {orgs.map((item) => {
        const plan = item.entitlement?.effectivePlan ?? 'gratuito';
        return (
          <li key={item.organization.id}>
            <Link to={`/empresas/${item.organization.id}`} className={css({ display: 'block', _focusVisible: { borderRadius: 'lg' } })}>
              <Card className={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3', py: '4', _hover: { borderColor: 'brand' } })}>
                <div className={css({ minW: 0 })}>
                  <p className={css({ textStyle: 'h3', overflow: 'hidden', textOverflow: 'ellipsis' })}>{item.organization.name}</p>
                  <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap', mt: '2' })}>
                    <Badge tone="brand">{roleLabel(item.membership.role)}</Badge>
                    <Badge tone={plan === 'gratuito' ? 'neutral' : 'success'}>{planName(plan)}</Badge>
                  </div>
                </div>
                <ChevronRight size={22} aria-hidden="true" className={css({ color: 'text.muted', flexShrink: 0 })} />
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
