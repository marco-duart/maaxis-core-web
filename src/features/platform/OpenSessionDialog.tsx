import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { Button } from '@/design-system/Button';
import { Dialog } from '@/design-system/Dialog';
import { Field } from '@/design-system/Field';
import { Select, Textarea } from '@/design-system/Input';
import { Notice } from '@/design-system/Notice';
import { applyServerError } from '@/features/interaction/form-errors';
import { keys } from '@/features/portal/queries';
import { toast } from '@/stores/toast.store';

const schema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo (pelo menos 5 letras).').max(300, 'Use no máximo 300 caracteres.'),
  hours: z.coerce.number().int().min(1).max(12),
});
type Input = z.input<typeof schema>;
type Values = z.output<typeof schema>;

const OVERRIDES = {
  FORBIDDEN: 'O dono desligou o acesso do suporte nesta empresa.',
  PLAN_LIMIT: 'O plano desta empresa não inclui acesso do suporte.',
  ALREADY_MEMBER: 'Você já tem uma sessão aberta nesta empresa. Encerre antes de abrir outra.',
  ORG_SUSPENDED: 'Esta empresa está suspensa.',
} as const;

export interface TargetOrg {
  id: string;
  name: string;
}

/** Abre uma sessão de suporte: motivo obrigatório (fica no histórico que o dono vê) e duração de 1 a 12 horas. */
export function OpenSessionDialog({ org, onClose }: { org: TargetOrg | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const open = useMutation({ mutationFn: (body: { orgId: string; reason: string; hours: number }) => unwrap(api.POST('/api/v1/support/sessions', { body })) });
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Input, unknown, Values>({ resolver: zodResolver(schema), defaultValues: { reason: '', hours: 4 } });

  const close = () => {
    reset();
    setFormError(null);
    onClose();
  };

  const submit = handleSubmit(async (values) => {
    if (!org) return;
    setFormError(null);
    try {
      await open.mutateAsync({ orgId: org.id, reason: values.reason, hours: values.hours });
    } catch (error) {
      return setFormError(applyServerError(error, setError, ['reason', 'hours'] as const, OVERRIDES));
    }
    await queryClient.invalidateQueries({ queryKey: keys.orgs });
    toast.success(`Sessão aberta em ${org.name}.`);
    close();
  });

  return (
    <Dialog
      open={org !== null}
      onClose={close}
      title={`Abrir sessão em ${org?.name ?? ''}`}
      description="O dono vê a data, o seu nome e o motivo no histórico da empresa."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button type="submit" form="abrir-sessao" loading={isSubmitting}>
            Abrir sessão
          </Button>
        </>
      }
    >
      <form id="abrir-sessao" onSubmit={submit} noValidate className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
        {formError && <Notice tone="danger">{formError}</Notice>}
        <Field label="Motivo" required error={errors.reason?.message}>
          <Textarea rows={3} maxLength={300} {...register('reason')} />
        </Field>
        <Field label="Por quanto tempo?" error={errors.hours?.message}>
          <Select {...register('hours')}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
              <option key={h} value={h}>
                {h === 1 ? '1 hora' : `${h} horas`}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
