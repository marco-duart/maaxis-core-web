import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import type { components } from '@/api/schema';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PageHeader } from '@/design-system/PageHeader';
import { Spinner } from '@/design-system/Spinner';
import { applyServerError } from '@/features/interaction/form-errors';
import { keys, useMe } from '@/features/portal/queries';
import { VerifyEmailBanner } from '@/features/portal/VerifyEmailBanner';
import { IMAGE_ERRORS, uploadImage } from '@/features/uploads/upload-image';
import { formatPhone, isValidPhone, nextPhoneValue, phoneDigits } from '@/lib/phone';
import { reportError } from '@/lib/report-error';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';
import { ChangeEmailForm } from './ChangeEmailForm';

type User = components['schemas']['User'];

const schema = z.object({
  name: z.string().trim().min(2, 'Informe o seu nome.').max(120, 'Nome muito longo.'),
  phone: z.string().refine(isValidPhone, 'Confira o WhatsApp (com DDD).'),
});
type Values = z.infer<typeof schema>;

/** Atualiza o cache da pessoa com o que o Core devolveu (o nome do menu e o do perfil mudam juntos). */
function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string; phone?: string | null; avatarUrl?: string | null }) => unwrap(api.PATCH('/api/v1/me', { body })),
    onSuccess: (user) => queryClient.setQueryData(keys.me, user),
  });
}

function AvatarField({ user }: { user: User }) {
  const input = useRef<HTMLInputElement>(null);
  const save = useSaveProfile();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    if (!file.type.startsWith('image/')) return setProblem('Escolha uma foto ou imagem.');
    if (file.size > 8 * 1024 * 1024) return setProblem('Escolha uma imagem de até 8 MB.');
    setBusy(true);
    try {
      const image = await uploadImage(file, 'avatar');
      await save.mutateAsync({ avatarUrl: image.url });
      toast.success('Foto atualizada.');
    } catch (error) {
      reportError(error, IMAGE_ERRORS);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async () => {
    try {
      await save.mutateAsync({ avatarUrl: null });
      toast.success('Foto removida.');
    } catch (error) {
      reportError(error);
    }
  };

  return (
    <div className={css({ display: 'flex', alignItems: 'center', gap: '4', flexWrap: 'wrap' })}>
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt={`Foto de ${user.name}`} width={80} height={80} className={css({ w: '80px', h: '80px', borderRadius: 'full', objectFit: 'cover' })} />
      ) : (
        <span aria-hidden="true" className={css({ w: '80px', h: '80px', borderRadius: 'full', bg: 'brand', color: 'text.onBrand', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'heading', fontWeight: '700', fontSize: '32px' })}>
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '2', alignItems: 'flex-start' })}>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void choose(e.target.files?.[0])} aria-label="Escolher a sua foto" />
        <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
          <Button variant="secondary" loading={busy} onClick={() => input.current?.click()}>
            {user.avatarUrl ? 'Trocar foto' : 'Escolher foto'}
          </Button>
          {user.avatarUrl && (
            <Button variant="ghost" onClick={() => void remove()} disabled={busy}>
              Remover foto
            </Button>
          )}
        </div>
        {problem && (
          <p role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}

function DataForm({ user }: { user: User }) {
  const save = useSaveProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, control, handleSubmit, setError, reset, formState: { errors, isSubmitting, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, phone: user.phone ? formatPhone(user.phone) : '' },
  });

  // se o Core devolver outra versão (ex.: salvou), o formulário passa a mostrar o que ficou gravado
  useEffect(() => reset({ name: user.name, phone: user.phone ? formatPhone(user.phone) : '' }), [user.name, user.phone, reset]);

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync({ name: values.name, phone: phoneDigits(values.phone) || null });
      toast.success('Dados salvos.');
    } catch (error) {
      setFormError(applyServerError(error, setError, ['name', 'phone'] as const));
    }
  });

  return (
    <form onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {formError && <Notice tone="danger">{formError}</Notice>}
      <Field label="Seu nome" error={errors.name?.message}>
        <Input autoComplete="name" {...register('name')} />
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
      <Button type="submit" size="lg" loading={isSubmitting} disabled={!isDirty} className={css({ alignSelf: 'flex-start' })}>
        Salvar
      </Button>
    </form>
  );
}

/** `/perfil` — nome, foto, WhatsApp e e-mail (a troca do e-mail tem o próprio formulário, com senha e confirmação, §5.9). */
export function ProfilePage() {
  usePageTitle('Perfil');
  const me = useMe();
  if (me.isPending) return <Spinner label="Carregando o seu perfil…" />;
  if (me.isError) return <ErrorState message={friendlyMessage(me.error)} onRetry={() => void me.refetch()} />;
  const user = me.data;

  return (
    <>
      <PageHeader title="Meu perfil" />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '5', maxW: '640px' })}>
        {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
          <h2 className={css({ textStyle: 'h3' })}>Foto e dados</h2>
          <AvatarField user={user} />
          <DataForm user={user} />
        </Card>
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h2 className={css({ textStyle: 'h3' })}>E-mail</h2>
          <ChangeEmailForm user={user} />
        </Card>
      </div>
    </>
  );
}
