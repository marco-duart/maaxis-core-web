import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { css } from 'styled-system/css';
import { friendlyMessage } from '@/api/messages';
import type { components } from '@/api/schema';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ConfirmDialog } from '@/design-system/ConfirmDialog';
import { EmptyState, ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { useMe } from '@/features/portal/queries';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { reportError } from '@/lib/report-error';
import { canManage, isOwner, roleLabel } from '@/lib/roles';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';
import { InviteDialog } from './InviteDialog';
import { MemberDialog } from './MemberDialog';
import { useInvitations, useMembers, useRemoveMember, useRevokeInvitation, useTeamRefresh } from './queries';
import { accessChips } from './team-utils';

type Member = components['schemas']['Membership'];

/** `/empresas/:id/equipe` — quem faz parte, com que papel e acesso, e os convites esperando resposta. Só dono e administrador (§3.1). */
export function TeamPage() {
  usePageTitle('Equipe');
  const { organization, membership } = useOrgItem();
  const manager = canManage(membership.role);
  const me = useMe();
  const members = useMembers(organization.id, manager);
  const invitations = useInvitations(organization.id, manager);
  const refresh = useTeamRefresh(organization.id);
  const remove = useRemoveMember(organization.id);
  const revoke = useRevokeInvitation(organization.id);
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);
  const activeApps = organization.apps.filter((a) => a.status === 'ACTIVE').map((a) => a.app);
  const actorIsOwner = isOwner(membership.role);

  if (!manager) return <EmptyState title="Só o dono e os administradores veem a equipe" description="Peça a eles se precisar de algo." />;
  if (members.isPending || invitations.isPending) return <Spinner label="Carregando a equipe…" />;
  if (members.isError) return <ErrorState message={friendlyMessage(members.error)} onRetry={() => void members.refetch()} />;

  const pending = (invitations.data ?? []).filter((i) => i.status === 'PENDING');
  // quem administra não mexe em dono (o Core também recusa); só o dono mexe em dono
  const canTouch = (m: Member) => m.role !== 'OWNER' || actorIsOwner;

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.userId);
      await refresh();
      toast.success(`${removing.user.name} saiu da equipe.`);
      setRemoving(null);
    } catch (error) {
      setRemoving(null);
      reportError(error, { LAST_OWNER: 'A empresa precisa ter pelo menos um dono.' });
    }
  };

  const cancelInvite = async (id: string) => {
    try {
      await revoke.mutateAsync(id);
      await refresh();
      toast.success('Convite cancelado.');
    } catch (error) {
      reportError(error);
    }
  };

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '8' })}>
      <section aria-labelledby="membros" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <div className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3', flexWrap: 'wrap' })}>
          <h2 id="membros" className={css({ textStyle: 'h2' })}>
            Pessoas da equipe
          </h2>
          <Button onClick={() => setInviting(true)}>
            <UserPlus size={18} aria-hidden="true" />
            Convidar pessoa
          </Button>
        </div>
        <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
          {members.data
            ?.filter((m) => m.status === 'ACTIVE')
            .map((m) => (
              <li key={m.id}>
                <Card className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', py: '4' })}>
                  <div className={css({ minW: 0, display: 'flex', flexDirection: 'column', gap: '2' })}>
                    <p className={css({ textStyle: 'label' })}>
                      {m.user.name}
                      {m.userId === me.data?.id && <span className={css({ color: 'text.muted', fontWeight: '400' })}> (você)</span>}
                    </p>
                    {m.user.email && <p className={css({ textStyle: 'bodySm', color: 'text.muted', overflowWrap: 'anywhere' })}>{m.user.email}</p>}
                    <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                      <Badge tone="brand">{roleLabel(m.role)}</Badge>
                      {m.role === 'MEMBER' && accessChips(m.appRoles).map((chip) => <Badge key={chip}>{chip}</Badge>)}
                      {m.role === 'MEMBER' && accessChips(m.appRoles).length === 0 && <Badge tone="warning">Sem aplicativos</Badge>}
                    </div>
                  </div>
                  {canTouch(m) && m.role !== 'SUPPORT' && (
                    <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                      <Button variant="secondary" onClick={() => setEditing(m)} aria-label={`Mudar o acesso de ${m.user.name}`}>
                        Mudar acesso
                      </Button>
                      <Button variant="ghost" onClick={() => setRemoving(m)} aria-label={`Tirar ${m.user.name} da equipe`}>
                        Tirar da equipe
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            ))}
        </ul>
      </section>

      {pending.length > 0 && (
        <section aria-labelledby="convites" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h2 id="convites" className={css({ textStyle: 'h2' })}>
            Convites esperando resposta
          </h2>
          <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
            {pending.map((i) => (
              <li key={i.id}>
                <Card className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', py: '4' })}>
                  <div>
                    <p className={css({ textStyle: 'label' })}>{i.email ?? formatPhone(i.phone ?? '')}</p>
                    <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
                      {i.role === 'ADMIN' ? 'Administrador' : 'Equipe'} · vale até {formatDate(i.expiresAt)}
                    </p>
                  </div>
                  <Button variant="ghost" onClick={() => void cancelInvite(i.id)} aria-label={`Cancelar o convite de ${i.email ?? formatPhone(i.phone ?? '')}`}>
                    Cancelar convite
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <InviteDialog open={inviting} onClose={() => setInviting(false)} orgId={organization.id} orgName={organization.name} activeApps={activeApps} />
      <MemberDialog key={editing?.id ?? 'nenhum'} member={editing} onClose={() => setEditing(null)} orgId={organization.id} orgName={organization.name} activeApps={activeApps} actorIsOwner={actorIsOwner} />
      <ConfirmDialog
        open={removing !== null}
        title="Tirar da equipe?"
        description={removing ? `${removing.user.name} perde o acesso à empresa e aos aplicativos. Os dados dela continuam guardados.` : undefined}
        confirmLabel="Tirar da equipe"
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmRemove()}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
