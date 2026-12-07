import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download, ExternalLink as OpenIcon } from 'lucide-react';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import { APPS } from '@/config/app-list';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { PageHeader } from '@/design-system/PageHeader';
import { Spinner } from '@/design-system/Spinner';
import { useMyOrgs } from '@/features/portal/queries';
import { reportError } from '@/lib/report-error';
import { isOwner } from '@/lib/roles';
import { usePageTitle } from '@/lib/usePageTitle';
import { toast } from '@/stores/toast.store';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { DeleteOrgDialog } from './DeleteOrgDialog';
import { exportFilename, saveJsonFile } from './download';
import type { OwnedOrg } from './transfer-check';

/** `/privacidade` — baixar os meus dados, excluir a empresa (só o dono) e excluir a conta (§5.7). */
export function PrivacyPage() {
  usePageTitle('Privacidade');
  const orgs = useMyOrgs();
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletingOrg, setDeletingOrg] = useState<OwnedOrg | null>(null);
  const download = useMutation({
    mutationFn: () => unwrap(api.GET('/api/v1/me/export')),
    onSuccess: (data) => {
      saveJsonFile(exportFilename(), data);
      toast.success('Pronto! O arquivo com os seus dados foi baixado.');
    },
    onError: (error) => reportError(error),
  });

  if (orgs.isPending) return <Spinner label="Carregando…" />;
  if (orgs.isError) return <ErrorState message={friendlyMessage(orgs.error)} onRetry={() => void orgs.refetch()} />;

  const owned = orgs.data.filter((i) => isOwner(i.membership.role)).map((i) => ({ id: i.organization.id, name: i.organization.name }));

  return (
    <>
      <PageHeader title="Privacidade e dados" subtitle="Leve os seus dados com você ou apague o que não quer mais guardar." />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '5', maxW: '640px' })}>
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
          <h2 className={css({ textStyle: 'h3' })}>Baixar os meus dados</h2>
          <p className={css({ textStyle: 'body', color: 'text.muted' })}>Um arquivo com os dados da sua conta: nome, e-mail, empresas de que você faz parte, termos que você aceitou e aparelhos conectados.</p>
          <Button variant="secondary" onClick={() => download.mutate()} loading={download.isPending} className={css({ alignSelf: 'flex-start' })}>
            <Download size={18} aria-hidden="true" />
            Baixar os meus dados
          </Button>
        </Card>

        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
          <h2 className={css({ textStyle: 'h3' })}>Dados dentro de cada aplicativo</h2>
          <p className={css({ textStyle: 'body', color: 'text.muted' })}>Clientes, pedidos e outros dados do dia a dia ficam guardados em cada aplicativo. Para levar esses dados, peça a exportação dentro do aplicativo.</p>
          <ul className={css({ display: 'flex', gap: '2', flexWrap: 'wrap', listStyle: 'none', p: 0, m: 0 })}>
            {APPS.map((app) => (
              <li key={app.key}>
                <a href={app.webUrl} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', minH: '44px', px: '4', borderRadius: 'md', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', _hover: { borderColor: 'brand' } })}>
                  <OpenIcon size={16} aria-hidden="true" />
                  Abrir {app.name}
                </a>
              </li>
            ))}
          </ul>
        </Card>

        {owned.length > 0 && (
          <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
            <h2 className={css({ textStyle: 'h3' })}>Excluir uma empresa</h2>
            <p className={css({ textStyle: 'body', color: 'text.muted' })}>Só o dono pode excluir. Vamos pedir a sua senha e o nome da empresa.</p>
            <ul className={css({ display: 'flex', flexDirection: 'column', gap: '2', listStyle: 'none', p: 0, m: 0 })}>
              {owned.map((org) => (
                <li key={org.id} className={css({ display: 'flex', gap: '3', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', minH: '48px' })}>
                  <span className={css({ textStyle: 'label', overflowWrap: 'anywhere' })}>{org.name}</span>
                  <Button variant="danger" onClick={() => setDeletingOrg(org)} aria-label={`Excluir a empresa ${org.name}`}>
                    Excluir empresa
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', borderColor: 'danger' })}>
          <h2 className={css({ textStyle: 'h3' })}>Excluir a minha conta</h2>
          <p className={css({ textStyle: 'body', color: 'text.muted' })}>Apaga os seus dados pessoais e tira você de todos os aparelhos. Se você é o único dono de uma empresa com mais gente, passe o cargo de dono antes.</p>
          <Button variant="danger" onClick={() => setDeletingAccount(true)} className={css({ alignSelf: 'flex-start' })}>
            Excluir a minha conta
          </Button>
        </Card>
      </div>
      <DeleteAccountDialog open={deletingAccount} onClose={() => setDeletingAccount(false)} />
      <DeleteOrgDialog org={deletingOrg} onClose={() => setDeletingOrg(null)} />
    </>
  );
}
