import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ApiError } from '@/api/errors';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { css } from 'styled-system/css';
import { applyServerError } from './form-errors';
import { useLogin } from './queries';
import { loginSchema, type LoginValues } from './schemas';
import { useState } from 'react';

interface LoginFormProps {
  uid: string;
  defaultEmail: string;
  /** Aviso vindo de fora (ex.: "Já existe uma conta com esse e-mail. Quer entrar?" depois de um cadastro repetido). */
  notice?: string | undefined;
  /** Leva o foco ao primeiro campo ao montar. Falso quando a pessoa acabou de trocar de aba pelo teclado (o foco fica na aba). */
  autoFocusField: boolean;
  onExpired: () => void;
}

export function LoginForm({ uid, defaultEmail, notice, autoFocusField, onExpired }: LoginFormProps) {
  const login = useLogin(uid);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, setFocus, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: defaultEmail, password: '' } });

  // Foco no primeiro campo que falta: com o e-mail já preenchido (loginHint) a pessoa só digita a senha.
  useEffect(() => {
    if (autoFocusField) setFocus(defaultEmail ? 'password' : 'email');
  }, [setFocus, defaultEmail, autoFocusField]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login.mutateAsync(values);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INTERACTION_EXPIRED') return onExpired();
      setFormError(applyServerError(error, setError, ['email', 'password'], { RATE_LIMITED: 'Muitas tentativas. Espere 15 minutos ou redefina a senha.' }));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {notice && <Notice tone="info">{notice}</Notice>}
      {formError && <Notice tone="danger">{formError}</Notice>}
      <Field label="E-mail" error={errors.email?.message}>
        <Input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} {...register('email')} />
      </Field>
      <Field label="Senha" error={errors.password?.message}>
        <PasswordInput autoComplete="current-password" {...register('password')} />
      </Field>
      {/* loading continua depois do sucesso: a página está saindo para o app, e um segundo clique repetiria o envio */}
      <Button type="submit" size="lg" fullWidth loading={login.isPending || login.isSuccess}>
        Entrar
      </Button>
      <a href="/esqueci-senha" target="_blank" rel="noopener noreferrer" className={css({ alignSelf: 'center', textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600', minH: '44px', display: 'inline-flex', alignItems: 'center' })}>
        Esqueci minha senha
      </a>
    </form>
  );
}
