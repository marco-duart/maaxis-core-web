import { useMutation, useQueryClient } from '@tanstack/react-query';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ExternalLink } from '@/design-system/TextLink';
import { useLegalDocuments } from '@/features/legal/queries';
import { keys } from '@/features/portal/queries';
import { reportError } from '@/lib/report-error';
import { toast } from '@/stores/toast.store';

/** Para empresas criadas pelo painel ou antigas: o dono ainda não aceitou os Termos da empresa (não bloqueia nada, só pede). */
export function OrgTermsCard({ orgId, orgName }: { orgId: string; orgName: string }) {
  const queryClient = useQueryClient();
  const legal = useLegalDocuments();
  const terms = legal.data?.items.find((d) => d.kind === 'ORG_TERMS');
  const accept = useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/orgs/{id}/terms', { params: { path: { id: orgId } } })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.orgs });
      toast.success('Termos aceitos. Obrigado!');
    },
    onError: (error) => reportError(error),
  });

  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', borderColor: 'brand' })}>
      <h3 className={css({ textStyle: 'h3' })}>Aceite os Termos de Uso da empresa</h3>
      <p className={css({ textStyle: 'body', color: 'text.muted' })}>
        Para <strong>{orgName}</strong>, leia {terms ? <ExternalLink href={terms.url}>os Termos de Uso da empresa</ExternalLink> : 'os Termos de Uso da empresa'} e aceite. Você pode continuar usando tudo enquanto isso.
      </p>
      <Button onClick={() => accept.mutate()} loading={accept.isPending} className={css({ alignSelf: 'flex-start' })}>
        Aceitar os Termos
      </Button>
    </Card>
  );
}
