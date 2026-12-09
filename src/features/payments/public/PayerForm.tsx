import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input, Select } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { formatCep } from '@/lib/cep';
import { formatDocument } from '@/lib/document';
import { nextPhoneValue } from '@/lib/phone';
import { LINK_METHOD_LABEL } from '../labels';
import type { LinkMethod, PayBody } from '../types';
import { buildPayBody, emptyPayer, mapPayerErrors, payerSchema, UFS, type PayerField, type PayerValues } from './payer';

const FIELDS: readonly PayerField[] = ['name', 'document', 'email', 'phone', 'zip', 'street', 'number', 'complement', 'neighborhood', 'city', 'state'];

interface Props {
  methods: readonly LinkMethod[];
  /** Faz o pedido. Erro lançado aqui volta para o formulário (campo ou aviso). */
  onSubmit: (body: PayBody) => Promise<void>;
  /** Mensagem do topo para erros que não são de campo (já em português). */
  describeError: (error: unknown) => string;
}

/** Dados de quem paga. Só os campos que a forma de pagamento exige: o endereço aparece só no boleto. */
export function PayerForm({ methods, onSubmit, describeError }: Props) {
  const [formError, setFormError] = useState<string | null>(null);
  const first: LinkMethod = methods[0] ?? 'PIX';
  const { register, control, handleSubmit, setError, setFocus, formState: { errors, isSubmitting } } = useForm<PayerValues>({ resolver: zodResolver(payerSchema), defaultValues: emptyPayer(first) });
  const method = useWatch({ control, name: 'method' });
  const emailRequired = method === 'PIX';

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(buildPayBody(values));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
        const { fields, unmapped } = mapPayerErrors(error.errors);
        let firstField: PayerField | null = null;
        for (const field of FIELDS) {
          const message = fields[field];
          if (message) {
            setError(field, { type: 'server', message });
            firstField ??= field;
          }
        }
        if (firstField) setFocus(firstField);
        if (!firstField || unmapped > 0) setFormError('Confira os dados e tente de novo.');
        return;
      }
      setFormError(describeError(error));
    }
  });

  return (
    <form onSubmit={submit} noValidate aria-label="Dados para pagar" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      {formError && <Notice tone="danger">{formError}</Notice>}

      <fieldset className={css({ border: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: '1' })}>
        <legend className={css({ textStyle: 'label', mb: '1' })}>Como você quer pagar?</legend>
        {methods.map((m) => (
          <label key={m} className={css({ display: 'flex', gap: '3', alignItems: 'center', minH: '48px', cursor: 'pointer' })}>
            <input type="radio" value={m} {...register('method')} className={css({ w: '24px', h: '24px', accentColor: 'var(--colors-brand)', cursor: 'pointer' })} />
            {LINK_METHOD_LABEL[m]}
          </label>
        ))}
      </fieldset>

      <Field label="Seu nome completo" required error={errors.name?.message}>
        <Input autoComplete="name" {...register('name')} />
      </Field>
      <Controller
        control={control}
        name="document"
        render={({ field, fieldState }) => (
          <Field label="CPF ou CNPJ" required error={fieldState.error?.message} hint="Só números. É necessário para gerar o pagamento.">
            <Input inputMode="numeric" autoComplete="off" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} onChange={(e) => field.onChange(formatDocument(e.target.value))} />
          </Field>
        )}
      />
      <Field label={emailRequired ? 'E-mail' : 'E-mail (opcional)'} required={emailRequired} error={errors.email?.message} hint="Para receber o comprovante.">
        <Input type="email" inputMode="email" autoCapitalize="none" autoComplete="email" {...register('email')} />
      </Field>
      <Controller
        control={control}
        name="phone"
        render={({ field, fieldState }) => (
          <Field label="Telefone com DDD (opcional)" error={fieldState.error?.message}>
            <Input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(62) 99999-9999" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} onChange={(e) => field.onChange(nextPhoneValue(e.target.value, field.value))} />
          </Field>
        )}
      />

      {method === 'BOLETO' && (
        <fieldset className={css({ border: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: '4' })}>
          <legend className={css({ textStyle: 'h3', mb: '2' })}>Endereço (o boleto exige)</legend>
          <Controller
            control={control}
            name="zip"
            render={({ field, fieldState }) => (
              <Field label="CEP" required error={fieldState.error?.message}>
                <Input inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} onChange={(e) => field.onChange(formatCep(e.target.value))} />
              </Field>
            )}
          />
          <Field label="Rua" required error={errors.street?.message}>
            <Input autoComplete="address-line1" {...register('street')} />
          </Field>
          <div className={css({ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3' })}>
            <Field label="Número" required error={errors.number?.message}>
              <Input autoComplete="off" {...register('number')} />
            </Field>
            <Field label="Complemento" error={errors.complement?.message}>
              <Input autoComplete="address-line2" {...register('complement')} />
            </Field>
          </div>
          <Field label="Bairro" required error={errors.neighborhood?.message}>
            <Input autoComplete="address-level3" {...register('neighborhood')} />
          </Field>
          <div className={css({ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '3' })}>
            <Field label="Cidade" required error={errors.city?.message}>
              <Input autoComplete="address-level2" {...register('city')} />
            </Field>
            <Field label="Estado" required error={errors.state?.message}>
              <Select autoComplete="address-level1" {...register('state')}>
                <option value="">UF</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </fieldset>
      )}

      <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
        {method === 'BOLETO' ? 'Gerar boleto' : 'Gerar Pix'}
      </Button>
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Seus dados servem só para este pagamento e não ficam guardados neste aparelho.</p>
    </form>
  );
}
