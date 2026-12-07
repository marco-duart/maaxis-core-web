import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { FormSection } from '@/design-system/FormSection';
import { Input, Select, Textarea } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { ExternalLink } from '@/design-system/TextLink';
import { APPS } from '@/config/app-list';
import type { OrgAppKey } from '@/config/apps';
import { useLegalDocuments } from '@/features/legal/queries';
import { applyServerError } from '@/features/interaction/form-errors';
import type { MessageOverrides } from '@/api/messages';
import type { components } from '@/api/schema';
import { lookupCep, formatCep } from '@/lib/cep';
import { formatDocument } from '@/lib/document';
import { nextPhoneValue } from '@/lib/phone';
import { BrandColors } from './BrandColors';
import { LogoField } from './LogoField';
import { createOrgFormSchema, orgFormSchema, type LogoValue, type OrgFormValues } from './org-form';

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const;
const FIELDS = ['name', 'legalName', 'document', 'whatsapp', 'email', 'description', 'zip', 'street', 'number', 'complement', 'district', 'city', 'state', 'primaryColor', 'secondaryColor', 'acceptTerms'] as const;

interface OrgFormProps {
  mode: 'create' | 'edit';
  initial: OrgFormValues;
  /** Empresa que está sendo editada (documento já gravado, logo atual). */
  current?: components['schemas']['Organization'];
  /** `MEMBER`: vê tudo, não altera nada. */
  readOnly?: boolean;
  submitLabel: string;
  overrides?: MessageOverrides;
  /** Quem chama faz a chamada ao Core. Erro lançado aqui volta para o formulário (campo ou aviso). */
  onSubmit: (values: OrgFormValues, logo: LogoValue | null) => Promise<void>;
}

export function OrgForm({ mode, initial, current, readOnly = false, submitLabel, overrides, onSubmit }: OrgFormProps) {
  const create = mode === 'create';
  const legal = useLegalDocuments();
  const [formError, setFormError] = useState<string | null>(null);
  const [logo, setLogo] = useState<LogoValue | null>(current?.logoUrl ? { url: current.logoUrl, publicId: current.logoPublicId ?? '' } : null);
  const [cepNote, setCepNote] = useState<string | null>(null);
  const { register, control, handleSubmit, setError, setValue, setFocus, formState: { errors, isSubmitting } } = useForm<OrgFormValues>({
    resolver: zodResolver(create ? createOrgFormSchema : orgFormSchema),
    defaultValues: initial,
  });
  const colors = useWatch({ control, name: ['primaryColor', 'secondaryColor'] });
  const apps = useWatch({ control, name: 'activateApps' });
  const name = useWatch({ control, name: 'name' });

  useEffect(() => {
    if (create) setFocus('name');
  }, [create, setFocus]);

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values, logo);
    } catch (error) {
      setFormError(applyServerError(error, setError, FIELDS, overrides));
    }
  });

  const fillFromCep = async (zip: string) => {
    setCepNote(null);
    const address = await lookupCep(zip);
    if (!address) {
      if (zip.replace(/\D/g, '').length === 8) setCepNote('Não achamos esse CEP. Preencha o endereço à mão.');
      return;
    }
    setValue('street', address.street, { shouldDirty: true });
    setValue('district', address.district, { shouldDirty: true });
    setValue('city', address.city, { shouldDirty: true });
    setValue('state', address.state, { shouldDirty: true });
  };

  const terms = legal.data?.items.find((d) => d.kind === 'ORG_TERMS');
  const hasDocument = Boolean(current?.document);
  const memberView = readOnly && current !== undefined && current.document === null;

  return (
    <form onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
      {formError && <Notice tone="danger">{formError}</Notice>}
      {readOnly && <Notice tone="info">Você é da equipe desta empresa: pode ver os dados, mas só o dono e os administradores podem mudar.</Notice>}

      <FormSection title="Dados do negócio">
        <Field label="Nome do negócio" required error={errors.name?.message}>
          <Input autoComplete="organization" readOnly={readOnly} {...register('name')} />
        </Field>
        <Field label="Razão social (opcional)" error={errors.legalName?.message}>
          <Input readOnly={readOnly} {...register('legalName')} />
        </Field>
        {memberView ? (
          <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Só o dono e os administradores veem o CPF/CNPJ.</p>
        ) : (
          <Controller
            control={control}
            name="document"
            render={({ field, fieldState }) => (
              <Field label="CPF ou CNPJ (opcional)" hint={hasDocument ? 'Para trocar o documento, fale com o Suporte Axis.' : undefined} error={fieldState.error?.message}>
                <Input inputMode="numeric" autoComplete="off" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} readOnly={readOnly || hasDocument} onChange={(e) => field.onChange(formatDocument(e.target.value))} />
              </Field>
            )}
          />
        )}
        <Controller
          control={control}
          name="whatsapp"
          render={({ field, fieldState }) => (
            <Field label="WhatsApp do negócio" required error={fieldState.error?.message}>
              <Input type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(62) 99999-9999" name={field.name} ref={field.ref} onBlur={field.onBlur} value={field.value} readOnly={readOnly} onChange={(e) => field.onChange(nextPhoneValue(e.target.value, field.value))} />
            </Field>
          )}
        />
        <Field label="E-mail do negócio (opcional)" error={errors.email?.message}>
          <Input type="email" inputMode="email" autoCapitalize="none" readOnly={readOnly} {...register('email')} />
        </Field>
        <Field label="Descrição (opcional)" hint="Uma frase sobre o seu negócio." error={errors.description?.message}>
          <Textarea readOnly={readOnly} {...register('description')} />
        </Field>
      </FormSection>

      <FormSection title="Endereço" description="Opcional. Digite o CEP e a gente preenche o resto.">
        <Controller
          control={control}
          name="zip"
          render={({ field, fieldState }) => (
            <Field label="CEP" hint={cepNote ?? undefined} error={fieldState.error?.message}>
              <Input
                inputMode="numeric"
                autoComplete="postal-code"
                name={field.name}
                ref={field.ref}
                value={field.value}
                readOnly={readOnly}
                onBlur={field.onBlur}
                onChange={(e) => {
                  const next = formatCep(e.target.value);
                  field.onChange(next);
                  if (!readOnly && next.length === 9) void fillFromCep(next);
                }}
              />
            </Field>
          )}
        />
        <Field label="Rua" error={errors.street?.message}>
          <Input autoComplete="address-line1" readOnly={readOnly} {...register('street')} />
        </Field>
        <div className={css({ display: 'grid', gap: '4', gridTemplateColumns: { base: '1fr', sm: '1fr 2fr' } })}>
          <Field label="Número" error={errors.number?.message}>
            <Input readOnly={readOnly} {...register('number')} />
          </Field>
          <Field label="Complemento" error={errors.complement?.message}>
            <Input autoComplete="address-line2" readOnly={readOnly} {...register('complement')} />
          </Field>
        </div>
        <Field label="Bairro" error={errors.district?.message}>
          <Input readOnly={readOnly} {...register('district')} />
        </Field>
        <div className={css({ display: 'grid', gap: '4', gridTemplateColumns: { base: '1fr', sm: '2fr 1fr' } })}>
          <Field label="Cidade" error={errors.city?.message}>
            <Input autoComplete="address-level2" readOnly={readOnly} {...register('city')} />
          </Field>
          <Field label="Estado" error={errors.state?.message}>
            <Select disabled={readOnly} {...register('state')}>
              <option value="">—</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </FormSection>

      <FormSection title="Logo e cores">
        <LogoField name={name || 'sua empresa'} url={logo?.url ?? null} disabled={readOnly} onUploaded={setLogo} />
        <BrandColors
          primary={colors[0]}
          secondary={colors[1]}
          disabled={readOnly}
          onChange={(next) => {
            setValue('primaryColor', next.primary, { shouldDirty: true });
            setValue('secondaryColor', next.secondary, { shouldDirty: true });
          }}
        />
      </FormSection>

      {create && (
        <FormSection title="Quais aplicativos você quer usar?" description="Pode ligar ou desligar depois. É grátis.">
          {APPS.filter((a) => a.access).map((app) => (
            <label key={app.key} className={css({ display: 'flex', gap: '3', alignItems: 'center', minH: '44px', cursor: 'pointer', textStyle: 'body' })}>
              <input
                type="checkbox"
                checked={apps.includes(app.key as OrgAppKey)}
                onChange={(e) => setValue('activateApps', e.target.checked ? [...apps, app.key as OrgAppKey] : apps.filter((k) => k !== app.key), { shouldDirty: true })}
                className={css({ w: '24px', h: '24px', accentColor: 'var(--colors-brand)', cursor: 'pointer' })}
              />
              {app.name}
            </label>
          ))}
        </FormSection>
      )}

      {create && (
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
          <label className={css({ display: 'flex', gap: '3', alignItems: 'flex-start', minH: '44px', cursor: 'pointer', textStyle: 'body' })}>
            <input type="checkbox" aria-invalid={errors.acceptTerms ? true : undefined} className={css({ w: '24px', h: '24px', flexShrink: 0, mt: '0.5', accentColor: 'var(--colors-brand)', cursor: 'pointer' })} {...register('acceptTerms')} />
            <span>Li e aceito {terms ? <ExternalLink href={terms.url}>os Termos de Uso da empresa</ExternalLink> : 'os Termos de Uso da empresa'}.</span>
          </label>
          {errors.acceptTerms && (
            <span role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
              {errors.acceptTerms.message}
            </span>
          )}
        </div>
      )}

      {!readOnly && (
        <Button type="submit" size="lg" loading={isSubmitting} className={css({ alignSelf: 'flex-start' })}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
}
