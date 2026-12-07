import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import type { components } from '@/api/schema';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { Badge } from '@/design-system/Badge';
import { applyServerError } from '@/features/interaction/form-errors';

const schema = z.object({
  newEmail: z.string().trim().min(1, 'Informe o novo e-mail.').max(254, 'E-mail muito longo.').pipe(z.email('Confira o e-mail.')),
  password: z.string().min(1, 'Informe a sua senha para confirmar.'),
});
type Values = z.infer<typeof schema>;

const OVERRIDES = {
  INVALID_CREDENTIALS: 'Senha incorreta.',
  EMAIL_TAKEN: 'Esse e-mail já é de outra conta.',
  EMAIL_NOT_VERIFIED: 'Confirme o seu e-mail atual antes de trocá-lo.',
  RATE_LIMITED: 'Muitos pedidos. Tente de novo em uma hora.',
} as const;

/**
 * Troca de e-mail: o Core manda um link para o endereço NOVO e a troca só vale quando a pessoa clica nele. Até lá o
 * e-mail mostrado continua o antigo.
 */
export function ChangeEmailForm({ user }: { user: components['schemas']['User'] }) {
  const [open, setOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const change = useMutation({ mutationFn: (body: Values) => unwrap(api.POST('/api/v1/me/email', { body })) });
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { newEmail: '', password: '' } });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await change.mutateAsync(values);
      setSentTo(values.newEmail);
      setOpen(false);
      reset();
    } catch (error) {
      setFormError(applyServerError(error, setError, ['newEmail', 'password'] as const, OVERRIDES));
    }
  });

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <div className={css({ display: 'flex', gap: '3', alignItems: 'center', flexWrap: 'wrap' })}>
        <span className={css({ textStyle: 'body', overflowWrap: 'anywhere' })}>{user.email ?? 'Sem e-mail'}</span>
        <Badge tone={user.emailVerified ? 'success' : 'warning'}>{user.emailVerified ? 'Confirmado' : 'Não confirmado'}</Badge>
      </div>
      {sentTo && <Notice tone="success">Mandamos um link para {sentTo}. A troca só vale quando você clicar nele.</Notice>}
      {!open ? (
        <Button variant="secondary" onClick={() => setOpen(true)} className={css({ alignSelf: 'flex-start' })}>
          Trocar e-mail
        </Button>
      ) : (
        <form onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          {formError && <Notice tone="danger">{formError}</Notice>}
          <Field label="Novo e-mail" error={errors.newEmail?.message}>
            <Input type="email" inputMode="email" autoComplete="off" autoCapitalize="none" {...register('newEmail')} />
          </Field>
          <Field label="Sua senha" hint="Para confirmar que é você." error={errors.password?.message}>
            <PasswordInput autoComplete="current-password" {...register('password')} />
          </Field>
          <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
            <Button type="submit" loading={isSubmitting}>
              Enviar o link
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setFormError(null);
                reset();
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
