import { MailWarning } from 'lucide-react';
import { css } from 'styled-system/css';
import { Notice } from '@/design-system/Notice';

/**
 * Faixa "Confirme o seu e-mail". O Core ainda não tem rota para reenviar o link (lacuna de 07/12/2026, project.md §5.9):
 * até o dono decidir, a faixa só orienta a procurar o e-mail. Não prometer reenvio.
 */
export function VerifyEmailBanner({ email }: { email: string | null }) {
  return (
    <Notice tone="info">
      <div className={css({ display: 'flex', gap: '3', alignItems: 'flex-start' })}>
        <MailWarning size={22} aria-hidden="true" className={css({ flexShrink: 0, mt: '0.5' })} />
        <div>
          <strong>Confirme o seu e-mail</strong>
          <p>Procure o e-mail da Conta Maaxis na sua caixa de entrada{email ? ` (${email})` : ''} e toque no link. Olhe também o spam.</p>
        </div>
      </div>
    </Notice>
  );
}
