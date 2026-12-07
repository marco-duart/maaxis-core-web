import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { PasswordStrengthMeter } from '@/design-system/PasswordStrengthMeter';
import { TextLink } from '@/design-system/TextLink';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/password';
import { usePageTitle } from '@/lib/usePageTitle';
import { applyServerError } from '@/features/interaction/form-errors';
import { AccountCard } from './AccountCard';
import { useResetPassword } from './queries';

const schema = z
  .object({
    password: z.string().min(PASSWORD_MIN, `Use pelo menos ${PASSWORD_MIN} caracteres.`).max(PASSWORD_MAX, `Use no máximo ${PASSWORD_MAX} caracteres.`),
    confirm: z.string().min(1, 'Repita a senha.'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'As senhas não são iguais.' });
type Values = z.infer<typeof schema>;

function RequestNewLink({ message }: { message: string }) {
  return (
    <AccountCard title="Link vencido">
      <Notice tone="danger">{message}</Notice>
      <TextLink to="/esqueci-senha">Pedir um link novo</TextLink>
    </AccountCard>
  );
}

/** `/redefinir-senha?token=…` — o link do e-mail. Senha nova + confirmação. */
export function ResetPasswordPage() {
  usePageTitle('Criar senha nova');
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const reset = useResetPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: '', confirm: '' } });
  const password = useWatch({ control, name: 'password' });

  const invalidMessage = friendlyMessage(new ApiError({ status: 400, code: 'INVALID_TOKEN', message: '' }));
  if (token === '' || expired) return <RequestNewLink message={invalidMessage} />;

  const onSubmit = handleSubmit(async ({ password: next }) => {
    setFormError(null);
    try {
      await reset.mutateAsync({ token, password: next });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_TOKEN') return setExpired(true);
      setFormError(applyServerError(error, setError, ['password'] as const));
    }
  });

  if (reset.isSuccess) {
    return (
      <AccountCard title="Senha alterada">
        <Notice tone="success">Pronto! Sua senha nova já vale. Volte ao aplicativo e entre com ela.</Notice>
      </AccountCard>
    );
  }

  return (
    <AccountCard title="Criar senha nova" intro="Escolha uma senha que você consiga lembrar.">
      <form onSubmit={onSubmit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="Senha nova" hint="Use pelo menos 8 caracteres." error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        <PasswordStrengthMeter password={password} />
        <Field label="Repita a senha nova" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...register('confirm')} />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={reset.isPending}>
          Salvar senha nova
        </Button>
      </form>
    </AccountCard>
  );
}
