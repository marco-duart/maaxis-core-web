import { ExternalLink as OpenIcon } from 'lucide-react';
import { Link } from 'react-router';
import { css } from 'styled-system/css';
import { Card } from '@/design-system/Card';
import { APPS } from '@/config/app-list';
import type { OrgItem } from '@/features/portal/useOrgItem';
import { appAction } from './app-action';

const primaryLink = css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '2', minH: '48px', px: '4', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } });
const secondaryLink = css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '48px', px: '4', borderRadius: 'md', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', _hover: { borderColor: 'brand' } });

export function AppCards({ orgs }: { orgs: readonly OrgItem[] }) {
  return (
    <ul className={css({ display: 'grid', gridTemplateColumns: { base: '1fr', md: 'repeat(2, 1fr)' }, gap: '4', listStyle: 'none', p: 0, m: 0 })}>
      {APPS.map((app) => {
        const action = appAction(app, orgs);
        return (
          <li key={app.key}>
            <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4', h: '100%' })}>
              <div className={css({ display: 'flex', gap: '3', alignItems: 'center' })}>
                <img src={app.icon} alt="" width={48} height={48} className={css({ borderRadius: 'lg', flexShrink: 0 })} />
                <div>
                  <h3 className={css({ textStyle: 'h3' })}>{app.name}</h3>
                  <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>{app.blurb}</p>
                </div>
              </div>
              <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap', mt: 'auto' })}>
                {action.kind === 'open' && (
                  <>
                    <a href={app.webUrl} target="_blank" rel="noopener noreferrer" className={primaryLink}>
                      <OpenIcon size={16} aria-hidden="true" />
                      Abrir no navegador
                      <span className={css({ srOnly: true })}> {app.name}</span>
                    </a>
                    <a href={app.playUrl} target="_blank" rel="noopener noreferrer" className={secondaryLink}>
                      Baixar no Google Play
                      <span className={css({ srOnly: true })}> {app.name}</span>
                    </a>
                  </>
                )}
                {action.kind === 'activate' && (
                  <Link to={action.to} className={primaryLink}>
                    Ativar grátis
                    <span className={css({ srOnly: true })}> {app.name}</span>
                  </Link>
                )}
                {action.kind === 'ask-owner' && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Peça ao dono ou a um administrador da empresa para ativar.</p>}
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
