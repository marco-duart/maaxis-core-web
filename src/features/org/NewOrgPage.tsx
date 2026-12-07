import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { PageHeader } from '@/design-system/PageHeader';
import { PlanLimitCard } from '@/features/portal/PlanLimitCard';
import { keys } from '@/features/portal/queries';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';
import { OrgForm } from './OrgForm';
import { buildCreateBody, emptyOrgValues } from './org-form';

/** `/empresas/nova` — cadastrar o negócio (e aceitar os Termos de Uso da empresa, que o Core grava junto, §5.11). */
export function NewOrgPage() {
  usePageTitle('Cadastrar negócio');
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [limitFor, setLimitFor] = useState<string | null>(null);
  const create = useMutation({ mutationFn: (body: ReturnType<typeof buildCreateBody>) => unwrap(api.POST('/api/v1/orgs', { body })) });

  return (
    <>
      <PageHeader title="Cadastrar o meu negócio" subtitle="Leva um minuto. Depois você liga os aplicativos e chama a sua equipe." />
      {limitFor !== null && (
        <div>
          <PlanLimitCard orgName={limitFor} message="Você chegou ao limite de empresas do plano gratuito." />
        </div>
      )}
      <OrgForm
        mode="create"
        initial={emptyOrgValues()}
        submitLabel="Cadastrar o meu negócio"
        onSubmit={async (values, logo) => {
          setLimitFor(null);
          try {
            const created = await create.mutateAsync(buildCreateBody(values, logo));
            await queryClient.invalidateQueries({ queryKey: keys.orgs });
            toast.success('Negócio cadastrado!');
            navigate(`/empresas/${created.organization.id}`);
          } catch (error) {
            if (error instanceof ApiError && error.code === 'PLAN_LIMIT') return setLimitFor(values.name);
            throw error;
          }
        }}
      />
    </>
  );
}
