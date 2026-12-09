import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Notice } from '@/design-system/Notice';
import { PasswordInput } from '@/design-system/PasswordInput';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { toast } from '@/stores/toast.store';
import { useConnectPayments } from './queries';

// As credenciais só existem na memória deste formulário: nada vai para localStorage, sessionStorage, URL nem log, e o
// formulário é limpo assim que o Core aceita (ou recusa) o envio.
const prefix = /^(APP_USR|TEST)-/;
const schema = z.object({
  accessToken: z.string().trim().min(10, 'Informe a chave de acesso.').regex(prefix, 'A chave de acesso do Mercado Pago começa com APP_USR- ou TEST-.'),
  publicKey: z.string().trim().min(10, 'Informe a chave pública.').regex(prefix, 'A chave pública do Mercado Pago começa com APP_USR- ou TEST-.'),
  webhookSecret: z.string().trim().refine((v) => v === '' || v.length >= 16, 'A assinatura secreta tem pelo menos 16 caracteres.'),
});
const WEBHOOK_SECRET_HINT =
  'No Mercado Pago: Suas integrações > sua aplicação > Webhooks > “Assinatura secreta”. Pode deixar em branco, mas sem ela o Mercado Pago não confirma os pagamentos na hora.';
type Values = z.infer<typeof schema>;
const EMPTY: Values = { accessToken: '', publicKey: '', webhookSecret: '' };

interface Props {
  orgId: string;
  orgName: string;
  /** O Mercado Pago em modo manual pode pedir uma assinatura secreta das notificações; o campo é opcional e some só quando a conexão não usa avisos manuais. */
  askWebhookSecret: boolean;
  onDone: () => void;
  onCancel?: () => void;
}

/** Formulário "Conectar Mercado Pago": access token e chave pública como campos sensíveis. */
export function ConnectForm({ orgId, orgName, askWebhookSecret, onDone, onCancel }: Props) {
  const connect = useConnectPayments(orgId);
  const [formError, setFormError] = useState<string | null>(null);
  const [needsDocument, setNeedsDocument] = useState(false);
  const [needsPlan, setNeedsPlan] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setNeedsDocument(false);
    setNeedsPlan(false);
    try {
      const result = await connect.mutateAsync({ accessToken: values.accessToken, publicKey: values.publicKey, ...(values.webhookSecret ? { webhookSecret: values.webhookSecret } : {}) });
      reset(EMPTY); // some da memória do formulário
      if (result.status === 'ACTIVE') toast.success('Mercado Pago conectado. Você já pode receber pelo portal.');
      else if (result.status === 'ERROR') toast.warning('O Mercado Pago recusou a conexão. Veja o aviso na tela.');
      else toast.info('Estamos conectando o Mercado Pago. Isto leva alguns instantes.');
      onDone();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'PLAN_LIMIT') return setNeedsPlan(true);
        const byPath = error.fieldErrors();
        if (byPath['organization.document'] !== undefined) return setNeedsDocument(true);
        if (error.code === 'VALIDATION_ERROR') {
          let placed = 0;
          for (const field of ['accessToken', 'publicKey', 'webhookSecret'] as const) {
            const message = byPath[field];
            if (message) {
              setError(field, { type: 'server', message });
              placed += 1;
            }
          }
          // credencial recusada: o Core manda uma frase amigável em `detail` (nunca o que foi digitado)
          if (placed === 0) return setFormError(error.message && error.message !== 'Dados inválidos.' ? error.message : friendlyMessage(error));
          return;
        }
      }
      setFormError(friendlyMessage(error, { SERVICE_UNAVAILABLE: 'Não deu para falar com o Mercado Pago agora. Tente de novo em alguns minutos.' }));
    } finally {
      connect.reset(); // o TanStack Query não guarda as credenciais depois do envio
    }
  });

  return (
    <form onSubmit={submit} noValidate autoComplete="off" aria-label="Conectar Mercado Pago" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {needsPlan && <PlanLimitCard orgName={orgName} message="Receber pelo portal é uma função do Suporte Axis." />}
      {needsDocument && (
        <Notice tone="danger">
          Antes de conectar, preencha o CPF ou CNPJ da empresa.{' '}
          <Link to={`/empresas/${orgId}`} className={css({ textDecoration: 'underline', fontWeight: '600' })}>
            Preencher agora
          </Link>
        </Notice>
      )}
      {formError && <Notice tone="danger">{formError}</Notice>}
      <Field label="Chave de acesso (privada)" required error={errors.accessToken?.message} hint="No Mercado Pago aparece como “Access Token”. Começa com APP_USR- (ou TEST- para testar).">
        <PasswordInput autoComplete="off" data-1p-ignore data-lpignore="true" {...register('accessToken')} />
      </Field>
      <Field label="Chave pública" required error={errors.publicKey?.message} hint="No Mercado Pago aparece como “Public Key”. Também começa com APP_USR- (ou TEST-).">
        <PasswordInput autoComplete="off" data-1p-ignore data-lpignore="true" {...register('publicKey')} />
      </Field>
      {askWebhookSecret && (
        <Field label="Assinatura secreta dos avisos (opcional)" error={errors.webhookSecret?.message} hint={WEBHOOK_SECRET_HINT}>
          <PasswordInput autoComplete="off" data-1p-ignore data-lpignore="true" {...register('webhookSecret')} />
        </Field>
      )}
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>A Maaxis não guarda a sua senha do Mercado Pago e usa estas chaves só para ligar a sua conta. Não mande estas chaves por WhatsApp ou e-mail.</p>
      <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
        <Button type="submit" loading={isSubmitting}>
          Conectar Mercado Pago
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
