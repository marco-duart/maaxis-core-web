import { css } from 'styled-system/css';
import { Card } from '@/design-system/Card';
import { PageHeader } from '@/design-system/PageHeader';
import { usePageTitle } from '@/lib/usePageTitle';
import { ChangePasswordForm } from './ChangePasswordForm';
import { SessionsList } from './SessionsList';

/** `/seguranca` — trocar a senha e ver os aparelhos conectados (§5.10). */
export function SecurityPage() {
  usePageTitle('Segurança');
  return (
    <>
      <PageHeader title="Segurança" />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '8', maxW: '640px' })}>
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h2 className={css({ textStyle: 'h3' })}>Trocar a senha</h2>
          <ChangePasswordForm />
        </Card>
        <section aria-labelledby="aparelhos" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h2 id="aparelhos" className={css({ textStyle: 'h2' })}>
            Aparelhos conectados
          </h2>
          <SessionsList />
        </section>
      </div>
    </>
  );
}
