import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Input, Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { copyText } from '@/lib/clipboard';
import { completeMoneyInput, formatBRL, maskMoneyInput, moneyToCents } from '@/lib/money';
import { toast } from '@/stores/toast.store';
import { LINK_METHOD_LABEL } from './labels';
import { useCreateLink } from './queries';
import { linkWhatsappUrl } from './share';
import type { LinkMethod, PaymentLink } from './types';

const MIN_CENTS = 100;
const MAX_CENTS = 10_000_000;
const VALIDITY_DAYS = [1, 3, 7, 15, 30] as const;

const schema = z.object({
  description: z.string().trim().min(1, 'Escreva do que se trata o pagamento.').max(140, 'Use no máximo 140 letras.'),
  amount: z.string().superRefine((v, ctx) => {
    const cents = moneyToCents(v);
    if (cents === null) ctx.addIssue({ code: 'custom', message: 'Informe o valor, por exemplo 49,90.' });
    else if (cents < MIN_CENTS) ctx.addIssue({ code: 'custom', message: 'O valor mínimo é R$ 1,00.' });
    else if (cents > MAX_CENTS) ctx.addIssue({ code: 'custom', message: 'O valor máximo é R$ 100.000,00.' });
  }),
  methods: z.array(z.enum(['PIX', 'BOLETO'])).min(1, 'Escolha pelo menos uma forma de pagamento.'),
  expiresInDays: z.number().int().min(1).max(30),
});
type Values = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  orgId: string;
  orgName: string;
  /** Formas que a conexão do Mercado Pago aceita (`methods` do estado). */
  availableMethods: readonly string[];
  /** O Core disse que os recebimentos não estão ativos: o estado da tela precisa ser reconferido. */
  onNotActive: () => void;
}

const FIELD_OF_PATH: Record<string, keyof Values> = { description: 'description', amountCents: 'amount', methods: 'methods', expiresInDays: 'expiresInDays' };

export function NewLinkDialog({ open, onClose, orgId, orgName, availableMethods, onNotActive }: Props) {
  const create = useCreateLink(orgId);
  const methods = (['PIX', 'BOLETO'] as const).filter((m) => availableMethods.length === 0 || availableMethods.includes(m));
  const defaults: Values = { description: '', amount: '', methods: [...methods], expiresInDays: 7 };
  const [formError, setFormError] = useState<string | null>(null);
  const [needsPlan, setNeedsPlan] = useState(false);
  const [created, setCreated] = useState<PaymentLink | null>(null);
  const { register, control, handleSubmit, reset, setError, setValue, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const chosen = useWatch({ control, name: 'methods' });

  const close = () => {
    reset(defaults);
    setFormError(null);
    setNeedsPlan(false);
    setCreated(null);
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setNeedsPlan(false);
    const amountCents = moneyToCents(values.amount);
    if (amountCents === null) return;
    try {
      setCreated(await create.mutateAsync({ description: values.description.trim(), amountCents, methods: values.methods, expiresInDays: values.expiresInDays }));
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'PLAN_LIMIT') return setNeedsPlan(true);
        if (error.code === 'PAYMENTS_NOT_ACTIVE') {
          setFormError('Conecte o Mercado Pago antes de criar links de pagamento.');
          return onNotActive();
        }
        if (error.code === 'VALIDATION_ERROR') {
          let placed = 0;
          for (const [path, message] of Object.entries(error.fieldErrors())) {
            const field = FIELD_OF_PATH[path];
            if (field) {
              setError(field, { type: 'server', message });
              placed += 1;
            }
          }
          if (placed > 0) return;
        }
      }
      setFormError(friendlyMessage(error));
    }
  });

  const copy = async (url: string) => ((await copyText(url)) ? toast.success('Link copiado.') : toast.error('Não deu para copiar. Selecione o link e copie.'));

  if (created) {
    return (
      <Dialog open={open} onClose={close} title="Link criado" description="Mande este link para o seu cliente. Ele serve para um pagamento só." footer={<Button onClick={close}>Fechar</Button>}>
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <p className={css({ textStyle: 'body' })}>
            {created.description} · <strong>{formatBRL(created.amountCents)}</strong>
          </p>
          <Field label="Link de pagamento">
            <Input readOnly value={created.url} onFocus={(e) => e.currentTarget.select()} />
          </Field>
          <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>
            <Button onClick={() => void copy(created.url)}>Copiar link</Button>
            <a href={linkWhatsappUrl(created, orgName)} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '44px', px: '5', borderRadius: 'md', bg: 'surface.elevated', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', color: 'text', _hover: { borderColor: 'brand' } })}>
              Compartilhar pelo WhatsApp
            </a>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Novo link de pagamento"
      description="Você cria o link e manda para o seu cliente pagar por Pix ou boleto."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form="novo-link" loading={isSubmitting}>
            Criar link
          </Button>
        </>
      }
    >
      <form id="novo-link" onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {needsPlan && <PlanLimitCard orgName={orgName} message="Links de pagamento fazem parte do Suporte Axis." />}
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="Descrição" required error={errors.description?.message} hint="O cliente vê isto na hora de pagar. Ex.: Pedido 123 ou Consulta de sexta.">
          <Input maxLength={140} autoComplete="off" {...register('description')} />
        </Field>
        <Controller
          control={control}
          name="amount"
          render={({ field, fieldState }) => (
            <Field label="Valor (R$)" required error={fieldState.error?.message} hint="Use vírgula para os centavos. Ex.: 49,90">
              <Input inputMode="decimal" autoComplete="off" placeholder="0,00" name={field.name} ref={field.ref} value={field.value} onChange={(e) => field.onChange(maskMoneyInput(e.target.value))} onBlur={() => { field.onChange(completeMoneyInput(field.value)); field.onBlur(); }} />
            </Field>
          )}
        />
        <fieldset className={css({ border: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
          <legend className={css({ textStyle: 'label', mb: '1' })}>Como o cliente pode pagar?</legend>
          {methods.map((m: LinkMethod) => (
            <label key={m} className={css({ display: 'flex', gap: '3', alignItems: 'center', minH: '44px', cursor: 'pointer' })}>
              <input
                type="checkbox"
                checked={chosen.includes(m)}
                onChange={(e) => setValue('methods', e.target.checked ? [...chosen, m] : chosen.filter((x) => x !== m), { shouldValidate: true })}
                className={css({ w: '24px', h: '24px', accentColor: 'var(--colors-brand)', cursor: 'pointer' })}
              />
              {LINK_METHOD_LABEL[m]}
            </label>
          ))}
          {errors.methods?.message && (
            <span role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
              {errors.methods.message}
            </span>
          )}
        </fieldset>
        <Field label="Validade do link">
          <Select {...register('expiresInDays', { valueAsNumber: true })}>
            {VALIDITY_DAYS.map((d) => (
              <option key={d} value={d}>
                {d === 1 ? '1 dia' : `${d} dias`}
                {d === 7 ? ' (padrão)' : ''}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
