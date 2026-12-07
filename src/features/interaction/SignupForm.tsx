import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { PasswordStrengthMeter } from '@/design-system/PasswordStrengthMeter';
import { ExternalLink } from '@/design-system/TextLink';
import { useLegalDocuments } from '@/features/legal/queries';
import { phoneDigits, nextPhoneValue } from '@/lib/phone';
import { applyServerError } from './form-errors';
import { useSignup } from './queries';
import { signupSchema, type SignupValues } from './schemas';

interface SignupFormProps {
  uid: string;
  defaultEmail: string;
  /** Leva o foco ao primeiro campo ao montar (falso quando a pessoa trocou de aba pelo teclado: o foco fica na aba). */
  autoFocusField: boolean;
  /** Cadastro com e-mail que já existe: o pai troca para a aba "Entrar" com este e-mail. */
  onEmailTaken: (email: string) => void;
  onExpired: () => void;
}

export function SignupForm({ uid, defaultEmail, autoFocusField, onEmailTaken, onExpired }: SignupFormProps) {
  const signup = useSignup(uid);
  const legal = useLegalDocuments();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, control, handleSubmit, setError, setFocus, formState: { errors } } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: defaultEmail, phone: '', password: '', acceptTerms: false },
  });
  const password = useWatch({ control, name: 'password' });

  useEffect(() => {
    if (autoFocusField) setFocus('name');
  }, [setFocus, autoFocusField]);

  const terms = legal.data?.items.find((d) => d.kind === 'ACCOUNT_TERMS');
  const privacy = legal.data?.items.find((d) => d.kind === 'PRIVACY');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const phone = phoneDigits(values.phone);
    try {
      await signup.mutateAsync({ name: values.name, email: values.email, password: values.password, phone: phone === '' ? null : phone });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INTERACTION_EXPIRED') return onExpired();
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') return onEmailTaken(values.email);
      setFormError(applyServerError(error, setError, ['name', 'email', 'phone', 'password', 'acceptTerms'], { SERVICE_UNAVAILABLE: 'O cadastro está indisponível agora. Tente mais tarde.' }));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {formError && <Notice tone="danger">{formError}</Notice>}
      <Field label="Seu nome" error={errors.name?.message}>
        <Input autoComplete="name" {...register('name')} />
      </Field>
      <Field label="E-mail" error={errors.email?.message}>
        <Input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} {...register('email')} />
      </Field>
      <Controller
        control={control}
        name="phone"
        render={({ field, fieldState }) => (
          <Field label="WhatsApp (opcional)" hint="Para a equipe Maaxis falar com você." error={fieldState.error?.message}>
            <Input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(62) 99999-9999" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} onChange={(e) => field.onChange(nextPhoneValue(e.target.value, field.value))} />
          </Field>
        )}
      />
      <Field label="Senha" hint="Use pelo menos 8 caracteres." error={errors.password?.message}>
        <PasswordInput autoComplete="new-password" {...register('password')} />
      </Field>
      <PasswordStrengthMeter password={password} />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
        <label className={css({ display: 'flex', gap: '3', alignItems: 'flex-start', minH: '44px', cursor: 'pointer', textStyle: 'body' })}>
          <input type="checkbox" aria-invalid={errors.acceptTerms ? true : undefined} aria-describedby={errors.acceptTerms ? 'terms-error' : undefined} className={css({ w: '24px', h: '24px', flexShrink: 0, mt: '0.5', accentColor: 'var(--colors-brand)', cursor: 'pointer' })} {...register('acceptTerms')} />
          <span>
            Li e aceito os {terms ? <ExternalLink href={terms.url}>Termos de Uso</ExternalLink> : 'Termos de Uso'} e a {privacy ? <ExternalLink href={privacy.url}>Política de Privacidade</ExternalLink> : 'Política de Privacidade'}.
          </span>
        </label>
        {errors.acceptTerms && (
          <span id="terms-error" role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
            {errors.acceptTerms.message}
          </span>
        )}
      </div>
      <Button type="submit" size="lg" fullWidth loading={signup.isPending || signup.isSuccess}>
        Criar conta grátis
      </Button>
    </form>
  );
}
