import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ExternalLink as OpenIcon } from 'lucide-react';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ConfirmDialog } from '@/design-system/ConfirmDialog';
import { APPS } from '@/config/app-list';
import type { OrgAppKey } from '@/config/apps';
import { keys } from '@/features/portal/queries';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { reportError } from '@/lib/report-error';
import { canManage } from '@/lib/roles';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';

/** `/empresas/:id/aplicativos` — liga e desliga Dita, MostraAi e Profyla. Só dono e administrador mexem; a equipe só abre. */
export function AppsPage() {
  usePageTitle('Aplicativos');
  const { organization, membership } = useOrgItem();
  const queryClient = useQueryClient();
  const manager = canManage(membership.role);
  const [turningOff, setTurningOff] = useState<OrgAppKey | null>(null);

  const toggle = useMutation({
    mutationFn: ({ app, on }: { app: OrgAppKey; on: boolean }) =>
      unwrap(on ? api.POST('/api/v1/orgs/{id}/apps/{app}/activate', { params: { path: { id: organization.id, app } } }) : api.POST('/api/v1/orgs/{id}/apps/{app}/deactivate', { params: { path: { id: organization.id, app } } })),
    onSuccess: async (_data, { app, on }) => {
      await queryClient.invalidateQueries({ queryKey: keys.orgs });
      const name = APPS.find((a) => a.key === app)?.name ?? app;
      toast.success(on ? `${name} ligado para a sua empresa.` : `${name} desligado.`);
    },
    onError: (error) => reportError(error),
    onSettled: () => setTurningOff(null),
  });

  const stateOf = (app: OrgAppKey): 'on' | 'off' => (organization.apps.some((a) => a.app === app && a.status === 'ACTIVE') ? 'on' : 'off');
  const closing = APPS.find((a) => a.key === turningOff);

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <p className={css({ textStyle: 'body', color: 'text.muted' })}>Ligue os aplicativos que a sua empresa usa. É grátis.</p>
      <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
        {APPS.filter((a) => a.access).map((app) => {
          const key = app.key as OrgAppKey;
          const on = stateOf(key) === 'on';
          return (
            <li key={app.key}>
              <Card className={css({ display: 'flex', gap: '4', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' })}>
                <div className={css({ display: 'flex', gap: '3', alignItems: 'center', minW: 0 })}>
                  <img src={app.icon} alt="" width={48} height={48} className={css({ borderRadius: 'lg', flexShrink: 0 })} />
                  <div>
                    <h2 className={css({ textStyle: 'h3' })}>{app.name}</h2>
                    <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>{app.blurb}</p>
                    <div className={css({ mt: '2' })}>
                      <Badge tone={on ? 'success' : 'neutral'}>{on ? 'Ligado' : 'Desligado'}</Badge>
                    </div>
                  </div>
                </div>
                <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                  {on && (
                    <a href={app.webUrl} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', minH: '44px', px: '4', borderRadius: 'md', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', _hover: { borderColor: 'brand' } })}>
                      <OpenIcon size={16} aria-hidden="true" />
                      Abrir no navegador
                      <span className={css({ srOnly: true })}> {app.name}</span>
                    </a>
                  )}
                  {manager && on && (
                    <Button variant="ghost" onClick={() => setTurningOff(key)} aria-label={`Desligar ${app.name}`}>
                      Desligar
                    </Button>
                  )}
                  {manager && !on && (
                    <Button onClick={() => toggle.mutate({ app: key, on: true })} loading={toggle.isPending && toggle.variables.app === key} aria-label={`Ativar ${app.name} grátis`}>
                      Ativar grátis
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      {!manager && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Só o dono e os administradores ligam ou desligam aplicativos.</p>}
      <ConfirmDialog
        open={turningOff !== null}
        title={`Desligar o ${closing?.name ?? 'aplicativo'}?`}
        description="Os dados ficam guardados. Você pode ativar de novo quando quiser."
        confirmLabel="Desligar"
        destructive
        loading={toggle.isPending}
        onConfirm={() => turningOff && toggle.mutate({ app: turningOff, on: false })}
        onClose={() => setTurningOff(null)}
      />
    </div>
  );
}
