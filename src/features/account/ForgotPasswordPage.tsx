import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { usePageTitle } from '@/lib/usePageTitle';
import { AccountCard } from './AccountCard';
import { useForgotPassword } from './queries';

const schema = z.object({ email: z.string().trim().min(1, 'Informe o e-mail.').max(254, 'E-mail muito longo.').pipe(z.email('Confira o e-mail.')) });
type Values = z.infer<typeof schema>;

/** `/esqueci-senha` — pede o link. A resposta é sempre a mesma, exista a conta ou não (não revela quem tem conta). */
export function ForgotPasswordPage() {
  usePageTitle('Esqueci minha senha');
  const forgot = useForgotPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await forgot.mutateAsync(email);
    } catch (error) {
      setFormError(friendlyMessage(error));
    }
  });

  if (forgot.isSuccess) {
    return (
      <AccountCard title="Confira seu e-mail">
        <Notice tone="success">Se existir uma conta com esse e-mail, mandamos um link para criar uma senha nova. Ele vale por 30 minutos.</Notice>
        <p className={css({ textStyle: 'body', color: 'text.muted' })}>Não chegou? Olhe também a caixa de spam. Depois é só voltar à tela de entrada.</p>
      </AccountCard>
    );
  }

  return (
    <AccountCard title="Esqueci minha senha" intro="Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.">
      <form onSubmit={onSubmit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="E-mail" error={errors.email?.message}>
          <Input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} {...register('email')} />
        </Field>
        <Button type="submit" size="lg" fullWidth loading={forgot.isPending}>
          Enviar o link
        </Button>
      </form>
    </AccountCard>
  );
}
