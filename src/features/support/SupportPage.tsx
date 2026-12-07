import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import { Card } from '@/design-system/Card';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { Switch } from '@/design-system/Switch';
import { keys } from '@/features/portal/queries';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { formatDateTime, formatDuration } from '@/lib/format';
import { reportError } from '@/lib/report-error';
import { canManage } from '@/lib/roles';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';

/** `/empresas/:id/suporte` — a equipe da Maaxis só entra na conta se o dono ou administrador permitir (§5.6). */
export function SupportPage() {
  usePageTitle('Suporte');
  const { organization, membership } = useOrgItem();
  const queryClient = useQueryClient();
  const manager = canManage(membership.role);
  const sessions = useQuery({
    queryKey: keys.supportSessions(organization.id),
    queryFn: async () => (await unwrap(api.GET('/api/v1/orgs/{id}/support-sessions', { params: { path: { id: organization.id } } }))).items,
    enabled: manager,
  });
  const allow = useMutation({
    mutationFn: (allowed: boolean) => unwrap(api.PATCH('/api/v1/orgs/{id}/support-access', { params: { path: { id: organization.id } }, body: { allowed } })),
    onSuccess: async (_org, allowed) => {
      await queryClient.invalidateQueries({ queryKey: keys.orgs });
      toast.success(allowed ? 'A equipe M.A. Axis pode entrar na sua conta quando você pedir ajuda.' : 'A equipe M.A. Axis não pode mais entrar na sua conta.');
    },
    onError: (error) => reportError(error),
  });

  if (!manager) return <EmptyState title="Só o dono e os administradores veem o suporte" />;

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '6' })}>
      <Card>
        <Switch
          checked={organization.supportAccessAllowed}
          disabled={allow.isPending}
          onChange={(next) => allow.mutate(next)}
          label="Permitir que a equipe M.A. Axis entre na minha conta para ajudar"
          description="Só entra quem trabalha na M.A. Axis, com um motivo anotado, por algumas horas. Você pode desligar quando quiser."
        />
      </Card>
      <section aria-labelledby="historico" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <h2 id="historico" className={css({ textStyle: 'h2' })}>
          Quando a equipe entrou
        </h2>
        {sessions.isPending && <Spinner label="Carregando o histórico…" />}
        {sessions.isError && <ErrorState message={friendlyMessage(sessions.error)} onRetry={() => void sessions.refetch()} />}
        {sessions.data && sessions.data.length === 0 && <p className={css({ textStyle: 'body', color: 'text.muted' })}>A equipe M.A. Axis ainda não entrou na sua conta.</p>}
        {sessions.data && sessions.data.length > 0 && (
          <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
            {sessions.data.map((s) => (
              <li key={s.id}>
                <Card className={css({ py: '4' })}>
                  <p className={css({ textStyle: 'label' })}>
                    {formatDateTime(s.startedAt)} · {s.staff.name}
                  </p>
                  <p className={css({ textStyle: 'body', color: 'text.muted' })}>Motivo: {s.reason}</p>
                  <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
                    {s.status === 'OPEN' ? 'Aberta agora' : `Durou ${formatDuration(s.startedAt, s.endedAt ?? s.expiresAt)}`}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
