import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { setFlash } from '@/auth/flash';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { applyServerError } from '@/features/interaction/form-errors';
import { isOwner } from '@/lib/roles';
import { useMe, useMyOrgs } from '@/features/portal/queries';
import { orgsNeedingTransfer, type OwnedOrg } from './transfer-check';

const schema = z.object({ password: z.string().min(1, 'Informe a sua senha para confirmar.') });
type Values = z.infer<typeof schema>;

const OVERRIDES = { INVALID_CREDENTIALS: 'Senha incorreta.', RATE_LIMITED: 'Muitas tentativas. Espere 15 minutos.' } as const;

/**
 * Excluir a conta. O Core apaga os dados pessoais e encerra todas as sessões (inclusive esta): o portal só esquece a
 * sessão daqui e mostra "Sua conta foi excluída". Empresas em que a pessoa é a única dona e que têm mais gente travam a
 * exclusão (`OWNER_MUST_TRANSFER`): a tela diz quais são.
 */
export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { service } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const me = useMe();
  const orgs = useMyOrgs();
  const [formError, setFormError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<OwnedOrg[] | null>(null);
  const remove = useMutation({ mutationFn: (body: Values) => unwrap(api.POST('/api/v1/me/delete', { body })) });
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: '' } });

  const close = () => {
    reset();
    setFormError(null);
    setBlocked(null);
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setBlocked(null);
    try {
      await remove.mutateAsync(values);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'OWNER_MUST_TRANSFER') {
        const owned = (orgs.data ?? []).filter((i) => isOwner(i.membership.role)).map((i) => ({ id: i.organization.id, name: i.organization.name }));
        return setBlocked(await orgsNeedingTransfer(queryClient, me.data?.id ?? '', owned));
      }
      return setFormError(applyServerError(error, setError, ['password'] as const, OVERRIDES));
    }
    setFlash({ message: 'conta-excluida' });
    queryClient.clear();
    await service.clearLocalSession();
    navigate('/entrar', { replace: true });
  });

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Excluir a minha conta?"
      description="Isto não tem volta."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form="excluir-conta" variant="danger" loading={isSubmitting}>
            Excluir a minha conta
          </Button>
        </>
      }
    >
      <form id="excluir-conta" onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <ul className={css({ textStyle: 'body', color: 'text.muted', pl: '5', display: 'flex', flexDirection: 'column', gap: '1' })}>
          <li>Os seus dados pessoais são apagados.</li>
          <li>Você sai de todos os aparelhos.</li>
          <li>Empresas em que você é a única pessoa são excluídas junto.</li>
        </ul>
        {blocked && (
          <Notice tone="danger">
            <p>Antes de excluir a conta, passe o cargo de dono para outra pessoa, ou exclua {blocked.length === 1 ? 'esta empresa' : 'estas empresas'}:</p>
            <ul className={css({ pl: '5', display: 'flex', flexDirection: 'column', gap: '1', mt: '2' })}>
              {blocked.map((org) => (
                <li key={org.id}>
                  <Link to={`/empresas/${org.id}/equipe`} onClick={close} className={css({ textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600' })}>
                    {org.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Notice>
        )}
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="Sua senha" hint="Para confirmar que é você." error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
      </form>
    </Dialog>
  );
}
