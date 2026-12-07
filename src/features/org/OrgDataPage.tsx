import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { keys } from '@/features/portal/queries';
import { useOrgItem } from '@/features/portal/useOrgItem';
import { canManage } from '@/lib/roles';
import { toast } from '@/stores/toast.store';
import { OrgForm } from './OrgForm';
import { buildPatchBody, orgToValues, type PatchOrgBody } from './org-form';

/** `/empresas/:id` — dados da empresa. Edita com `If-Match` da versão lida; `MEMBER` só lê (§3.1). */
export function OrgDataPage() {
  const { organization, membership } = useOrgItem();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (input: { body: PatchOrgBody; version: number }) =>
      unwrap(api.PATCH('/api/v1/orgs/{id}', { params: { path: { id: organization.id }, header: { 'If-Match': `"${input.version}"` } }, body: input.body })),
  });

  return (
    <OrgForm
      // a chave é a versão: depois de salvar (ou de recarregar por conflito) o formulário nasce de novo com os dados atuais
      key={organization.version}
      mode="edit"
      initial={orgToValues(organization)}
      current={organization}
      readOnly={!canManage(membership.role)}
      submitLabel="Salvar"
      overrides={{ ORG_DOCUMENT_TAKEN: 'Já existe uma empresa cadastrada com esse CPF ou CNPJ.', SERVICE_UNAVAILABLE: 'Não deu para salvar agora. Tente de novo.' }}
      onSubmit={async (values, logo) => {
        try {
          await save.mutateAsync({ body: buildPatchBody(values, logo, organization), version: organization.version });
          await queryClient.invalidateQueries({ queryKey: keys.orgs });
          toast.success('Dados salvos.');
        } catch (error) {
          if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
            toast.info('Alguém mudou esses dados agora há pouco. Recarregamos para você.');
            await queryClient.invalidateQueries({ queryKey: keys.orgs });
            return;
          }
          throw error;
        }
      }}
    />
  );
}
