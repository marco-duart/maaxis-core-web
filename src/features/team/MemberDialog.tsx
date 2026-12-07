import { useState } from 'react';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { APPS } from '@/config/app-list';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import type { components } from '@/api/schema';
import { toast } from '@/stores/toast.store';
import type { OrgApp } from './invite-schema';
import { useTeamRefresh, useUpdateMember } from './queries';
import { buildAppRoles, selectedApps } from './team-utils';

interface MemberDialogProps {
  member: components['schemas']['Membership'] | null;
  onClose: () => void;
  orgId: string;
  orgName: string;
  activeApps: readonly string[];
  /** Só o dono promove alguém a dono. */
  actorIsOwner: boolean;
}

/** Muda o papel e os aplicativos de uma pessoa da equipe. */
export function MemberDialog({ member, onClose, orgId, orgName, activeApps, actorIsOwner }: MemberDialogProps) {
  const update = useUpdateMember(orgId);
  const refresh = useTeamRefresh(orgId);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(false);
  const [role, setRole] = useState<'OWNER' | 'ADMIN' | 'MEMBER'>(member && member.role !== 'SUPPORT' ? member.role : 'MEMBER');
  const [apps, setApps] = useState<OrgApp[]>(member ? selectedApps(member.appRoles) : []);
  const available = APPS.filter((a) => a.access && (activeApps.includes(a.key) || (member?.appRoles[a.key] ?? '') !== ''));

  if (!member) return null;

  const save = async () => {
    setError(null);
    setLimit(false);
    try {
      await update.mutateAsync({ userId: member.userId, role, appRoles: role === 'MEMBER' ? buildAppRoles(apps) : {} });
      await refresh();
      toast.success('Acesso atualizado.');
      onClose();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PLAN_LIMIT') return setLimit(true);
      setError(friendlyMessage(e, { LAST_OWNER: 'A empresa precisa ter pelo menos um dono.' }));
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Acesso de ${member.user.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void save()} loading={update.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {limit && <PlanLimitCard orgName={orgName} message="Esse acesso passa do limite do plano gratuito." />}
        {error && <Notice tone="danger">{error}</Notice>}
        <Field label="O que a pessoa pode fazer?">
          <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
            <option value="MEMBER">Equipe</option>
            <option value="ADMIN">Administrador</option>
            {actorIsOwner && <option value="OWNER">Dono</option>}
          </Select>
        </Field>
        {role === 'MEMBER' && (
          <fieldset className={css({ border: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
            <legend className={css({ textStyle: 'label', mb: '1' })}>Aplicativos que a pessoa pode usar</legend>
            {available.map((app) => (
              <label key={app.key} className={css({ display: 'flex', gap: '3', alignItems: 'center', minH: '44px', cursor: 'pointer' })}>
                <input
                  type="checkbox"
                  checked={apps.includes(app.key as OrgApp)}
                  onChange={(e) => setApps(e.target.checked ? [...apps, app.key as OrgApp] : apps.filter((k) => k !== app.key))}
                  className={css({ w: '24px', h: '24px', accentColor: 'var(--colors-brand)', cursor: 'pointer' })}
                />
                {app.name} ({app.access?.label})
              </label>
            ))}
          </fieldset>
        )}
      </div>
    </Dialog>
  );
}
