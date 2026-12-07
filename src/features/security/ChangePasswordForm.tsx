import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { setFlash } from '@/auth/flash';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { PasswordStrengthMeter } from '@/design-system/PasswordStrengthMeter';
import { TextLink } from '@/design-system/TextLink';
import { applyServerError } from '@/features/interaction/form-errors';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/password';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    newPassword: z.string().min(PASSWORD_MIN, `Use pelo menos ${PASSWORD_MIN} caracteres.`).max(PASSWORD_MAX, `Use no máximo ${PASSWORD_MAX} caracteres.`),
    confirm: z.string().min(1, 'Repita a senha nova.'),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'As senhas não são iguais.' });
type Values = z.infer<typeof schema>;

const OVERRIDES = { INVALID_CREDENTIALS: 'Senha atual não confere.', RATE_LIMITED: 'Muitas tentativas. Espere 15 minutos.' } as const;

/** O Core encerra TODAS as sessões ao trocar a senha (também a deste aparelho): `422` de conta sem senha vira o caminho "Criar senha pelo e-mail". */
const hasNoPassword = (error: unknown): boolean => error instanceof ApiError && error.status === 422 && [error.message, ...error.errors.map((e) => e.message)].some((t) => /não tem senha/i.test(t));

/**
 * Trocar a senha. Depois do `204` o Core já derrubou a sessão: o portal só esquece a sessão local (sem chamar o logout do
 * Core) e leva para "Senha trocada. Entre de novo com a nova senha." (§5.10).
 */
export function ChangePasswordForm() {
  const { service } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [noPassword, setNoPassword] = useState(false);
  const change = useMutation({ mutationFn: (body: { currentPassword: string; newPassword: string }) => unwrap(api.POST('/api/v1/me/password', { body })) });
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const next = useWatch({ control, name: 'newPassword' });

  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    setNoPassword(false);
    try {
      await change.mutateAsync({ currentPassword, newPassword });
    } catch (error) {
      if (hasNoPassword(error)) return setNoPassword(true);
      return setFormError(applyServerError(error, setError, ['currentPassword', 'newPassword'] as const, OVERRIDES));
    }
    setFlash({ message: 'senha-trocada' });
    queryClient.clear();
    await service.clearLocalSession();
    navigate('/entrar', { replace: true });
  });

  return (
    <form onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {noPassword && (
        <Notice tone="info">
          <p>Esta conta ainda não tem senha (você entrou de outro jeito).</p>
          <TextLink to="/esqueci-senha">Criar senha pelo e-mail</TextLink>
        </Notice>
      )}
      {formError && <Notice tone="danger">{formError}</Notice>}
      <Field label="Senha atual" error={errors.currentPassword?.message}>
        <PasswordInput autoComplete="current-password" {...register('currentPassword')} />
      </Field>
      <Field label="Senha nova" hint="Use pelo menos 8 caracteres." error={errors.newPassword?.message}>
        <PasswordInput autoComplete="new-password" {...register('newPassword')} />
      </Field>
      <PasswordStrengthMeter password={next} />
      <Field label="Repita a senha nova" error={errors.confirm?.message}>
        <PasswordInput autoComplete="new-password" {...register('confirm')} />
      </Field>
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Ao trocar a senha, você sai de todos os aparelhos e entra de novo com a senha nova.</p>
      <Button type="submit" size="lg" loading={isSubmitting} className={css({ alignSelf: 'flex-start' })}>
        Trocar a senha
      </Button>
    </form>
  );
}
