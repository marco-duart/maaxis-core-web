import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { APPS } from '@/config/app-list';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { keys, useMe, useMyOrgs } from '@/features/portal/queries';
import { formatDateTime } from '@/lib/format';
import { reportError } from '@/lib/report-error';
import { toast } from '@/stores/toast.store';

type OrgItem = NonNullable<ReturnType<typeof useMyOrgs>['data']>[number];

function SessionCard({ item }: { item: OrgItem }) {
  const queryClient = useQueryClient();
  const me = useMe();
  const orgId = item.organization.id;
  const sessions = useQuery({
    queryKey: keys.supportSessions(orgId),
    queryFn: async () => (await unwrap(api.GET('/api/v1/orgs/{id}/support-sessions', { params: { path: { id: orgId } } }))).items,
  });
  const mine = sessions.data?.find((s) => s.status === 'OPEN' && s.staff.id === me.data?.id);
  const end = useMutation({
    mutationFn: (id: string) => unwrap(api.POST('/api/v1/support/sessions/{id}/end', { params: { path: { id } } })),
    onSuccess: async () => {
      toast.success(`Sessão encerrada em ${item.organization.name}.`);
      await queryClient.invalidateQueries({ queryKey: keys.orgs });
      await queryClient.invalidateQueries({ queryKey: keys.supportSessions(orgId) });
    },
    onError: (error) => reportError(error),
  });
  const active = item.organization.apps.filter((a) => a.status === 'ACTIVE').map((a) => a.app);
  const apps = APPS.filter((a) => (active as string[]).includes(a.key));

  return (
    <li>
      <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
        <div className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' })}>
          <div>
            <h3 className={css({ textStyle: 'h3', overflowWrap: 'anywhere' })}>{item.organization.name}</h3>
            {mine && (
              <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
                Motivo: {mine.reason} · termina em {formatDateTime(mine.expiresAt)}
              </p>
            )}
          </div>
          <Button variant="secondary" onClick={() => mine && end.mutate(mine.id)} loading={end.isPending} disabled={!mine} aria-label={`Encerrar a sessão em ${item.organization.name}`}>
            Encerrar
          </Button>
        </div>
        {apps.length > 0 ? (
          <ul className={css({ display: 'flex', gap: '2', flexWrap: 'wrap', listStyle: 'none', p: 0, m: 0 })}>
            {apps.map((app) => (
              <li key={app.key}>
                <a href={app.webUrl} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', minH: '44px', px: '4', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } })}>
                  Abrir {app.name}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Esta empresa ainda não ligou nenhum aplicativo.</p>
        )}
      </Card>
    </li>
  );
}

/** Empresas em que a pessoa da equipe Maaxis está com sessão aberta agora (vínculo `SUPPORT`). */
export function OpenSessions() {
  const orgs = useMyOrgs();
  const open = (orgs.data ?? []).filter((i) => i.membership.role === 'SUPPORT');
  return (
    <section aria-labelledby="abertas" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h2 id="abertas" className={css({ textStyle: 'h2' })}>
        Sessões abertas
      </h2>
      {orgs.isSuccess && open.length === 0 && <p className={css({ textStyle: 'body', color: 'text.muted' })}>Você não tem nenhuma sessão aberta.</p>}
      {open.length > 0 && (
        <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
          {open.map((item) => (
            <SessionCard key={item.organization.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}
