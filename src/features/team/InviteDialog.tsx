import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Input, Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { APPS } from '@/config/app-list';
import { applyServerError } from '@/features/interaction/form-errors';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { nextPhoneValue, phoneDigits } from '@/lib/phone';
import { toast } from '@/stores/toast.store';
import { inviteSchema, type InviteValues } from './invite-schema';
import { useInvite, useTeamRefresh } from './queries';
import { buildAppRoles, inviteWhatsappUrl } from './team-utils';

interface InviteDialogProps {
  open: boolean;
  onClose: () => void;
  orgId: string;
  orgName: string;
  /** Apps ligados na empresa: só estes podem ser liberados (o Core recusa os outros). */
  activeApps: readonly string[];
}

const EMPTY: InviteValues = { via: 'email', email: '', phone: '', role: 'MEMBER', apps: [] };

export function InviteDialog({ open, onClose, orgId, orgName, activeApps }: InviteDialogProps) {
  const invite = useInvite(orgId);
  const refresh = useTeamRefresh(orgId);
  const [formError, setFormError] = useState<string | null>(null);
  const [limit, setLimit] = useState(false);
  const [sent, setSent] = useState<{ via: 'email' | 'whatsapp'; to: string; inviteUrl: string } | null>(null);
  const { register, control, handleSubmit, setError, setValue, reset, formState: { errors, isSubmitting } } = useForm<InviteValues>({ resolver: zodResolver(inviteSchema), defaultValues: EMPTY });
  const via = useWatch({ control, name: 'via' });
  const role = useWatch({ control, name: 'role' });
  const apps = useWatch({ control, name: 'apps' });
  const available = APPS.filter((a) => a.access && activeApps.includes(a.key));

  const close = () => {
    reset(EMPTY);
    setFormError(null);
    setLimit(false);
    setSent(null);
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setLimit(false);
    try {
      const created = await invite.mutateAsync({
        ...(values.via === 'email' ? { email: values.email } : { phone: phoneDigits(values.phone) }),
        role: values.role,
        appRoles: values.role === 'MEMBER' ? buildAppRoles(values.apps) : {},
      });
      await refresh();
      setSent({ via: values.via, to: values.via === 'email' ? values.email : values.phone, inviteUrl: created.inviteUrl });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'PLAN_LIMIT') return setLimit(true);
      setFormError(applyServerError(error, setError, ['email', 'phone', 'role'] as const));
    }
  });

  if (sent) {
    return (
      <Dialog open={open} onClose={close} title="Convite criado" footer={<Button onClick={close}>Fechar</Button>}>
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          {sent.via === 'whatsapp' ? (
            <>
              <p>Agora é só mandar o convite para {sent.to} pelo WhatsApp.</p>
              <a href={inviteWhatsappUrl(sent.to, orgName, sent.inviteUrl)} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '48px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600' })}>
                Enviar pelo WhatsApp
              </a>
            </>
          ) : (
            <p>Mandamos o convite para {sent.to}. A pessoa precisa abrir o link do e-mail para entrar na empresa.</p>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(sent.inviteUrl).then(() => toast.success('Link copiado.'), () => toast.error('Não deu para copiar. Selecione o link e copie.'));
            }}
          >
            Copiar o link do convite
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Convidar pessoa"
      description="A pessoa recebe um link para entrar na sua empresa."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form="convidar" loading={isSubmitting}>
            Criar convite
          </Button>
        </>
      }
    >
      <form id="convidar" onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {limit && <PlanLimitCard orgName={orgName} message="A equipe chegou ao limite de pessoas do plano gratuito." />}
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="Como enviar o convite?">
          <Select {...register('via')}>
            <option value="email">Por e-mail</option>
            <option value="whatsapp">Pelo WhatsApp</option>
          </Select>
        </Field>
        {via === 'email' ? (
          <Field label="E-mail da pessoa" error={errors.email?.message}>
            <Input type="email" inputMode="email" autoCapitalize="none" autoComplete="off" {...register('email')} />
          </Field>
        ) : (
          <Controller
            control={control}
            name="phone"
            render={({ field, fieldState }) => (
              <Field label="WhatsApp da pessoa" error={fieldState.error?.message}>
                <Input type="tel" inputMode="tel" placeholder="(62) 99999-9999" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} onChange={(e) => field.onChange(nextPhoneValue(e.target.value, field.value))} />
              </Field>
            )}
          />
        )}
        <Field label="O que a pessoa pode fazer?" hint={role === 'ADMIN' ? 'Administrador vê e mexe em tudo da empresa, menos nos donos.' : 'Equipe usa só os aplicativos que você marcar abaixo.'}>
          <Select {...register('role')}>
            <option value="MEMBER">Equipe</option>
            <option value="ADMIN">Administrador</option>
          </Select>
        </Field>
        {role === 'MEMBER' && (
          <fieldset className={css({ border: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
            <legend className={css({ textStyle: 'label', mb: '1' })}>Quais aplicativos a pessoa pode usar?</legend>
            {available.length === 0 && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Nenhum aplicativo ligado ainda. Ligue em “Aplicativos” e convide de novo, ou crie o convite agora e libere depois.</p>}
            {available.map((app) => (
              <label key={app.key} className={css({ display: 'flex', gap: '3', alignItems: 'center', minH: '44px', cursor: 'pointer' })}>
                <input
                  type="checkbox"
                  checked={apps.includes(app.key as InviteValues['apps'][number])}
                  onChange={(e) => setValue('apps', e.target.checked ? [...apps, app.key as InviteValues['apps'][number]] : apps.filter((k) => k !== app.key))}
                  className={css({ w: '24px', h: '24px', accentColor: 'var(--colors-brand)', cursor: 'pointer' })}
                />
                {app.name} ({app.access?.label})
              </label>
            ))}
          </fieldset>
        )}
      </form>
    </Dialog>
  );
}
