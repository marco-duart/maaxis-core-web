import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { applyServerError } from '@/features/interaction/form-errors';
import { keys } from '@/features/portal/queries';
import { friendlyMessage } from '@/api/messages';
import { toast } from '@/stores/toast.store';
import type { OwnedOrg } from './transfer-check';

const schema = z.object({ confirmName: z.string().min(1, 'Digite o nome da empresa.'), password: z.string().min(1, 'Informe a sua senha para confirmar.') });
type Values = z.infer<typeof schema>;

/**
 * Excluir a empresa (só o dono). O Core pede a senha e o nome igual ao cadastrado (confere sem os espaços das pontas, mas
 * diferencia maiúsculas). A tela confere o nome antes, para não gastar uma tentativa de senha à toa.
 */
export function DeleteOrgDialog({ org, onClose }: { org: OwnedOrg | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const remove = useMutation({ mutationFn: (vars: { id: string; body: Values }) => unwrap(api.POST('/api/v1/orgs/{id}/delete', { params: { path: { id: vars.id } }, body: vars.body })) });
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { confirmName: '', password: '' } });

  const close = () => {
    reset();
    setFormError(null);
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    if (!org) return;
    setFormError(null);
    if (values.confirmName.trim() !== org.name) return setError('confirmName', { type: 'manual', message: `O nome não confere. Digite exatamente: ${org.name}` });
    try {
      await remove.mutateAsync({ id: org.id, body: values });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') return setError('confirmName', { type: 'server', message: `O nome não confere. Digite exatamente: ${org.name}` });
      if (error instanceof ApiError && error.code === 'NOT_FOUND') {
        await queryClient.invalidateQueries({ queryKey: keys.orgs });
        return setFormError('Empresa não encontrada.');
      }
      return setFormError(applyServerError(error, setError, ['password'] as const, { INVALID_CREDENTIALS: 'Senha incorreta.', FORBIDDEN: 'Só o dono pode excluir a empresa.' }) ?? friendlyMessage(error));
    }
    queryClient.removeQueries({ queryKey: keys.org(org.id) });
    await queryClient.invalidateQueries({ queryKey: keys.orgs });
    toast.success(`A empresa ${org.name} foi excluída.`);
    close();
  });

  return (
    <Dialog
      open={org !== null}
      onClose={close}
      title={`Excluir ${org?.name ?? 'a empresa'}?`}
      description="Isto não tem volta."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form="excluir-empresa" variant="danger" loading={isSubmitting}>
            Excluir a empresa
          </Button>
        </>
      }
    >
      <form id="excluir-empresa" onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        <ul className={css({ textStyle: 'body', color: 'text.muted', pl: '5', display: 'flex', flexDirection: 'column', gap: '1' })}>
          <li>A equipe perde o acesso à empresa.</li>
          <li>Os aplicativos ligados nela deixam de funcionar para ela.</li>
        </ul>
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label={`Digite o nome da empresa: ${org?.name ?? ''}`} error={errors.confirmName?.message}>
          <Input autoComplete="off" {...register('confirmName')} />
        </Field>
        <Field label="Sua senha" hint="Para confirmar que é você." error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
      </form>
    </Dialog>
  );
}
