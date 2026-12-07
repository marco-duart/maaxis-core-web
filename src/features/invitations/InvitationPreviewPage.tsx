import { useParams } from 'react-router';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { formatDate } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { useInvitationPreview } from './queries';

const ROLE_TEXT = { ADMIN: 'administrador', MEMBER: 'membro' } as const;

/** `/convite/:token` — quem recebeu o link vê quem convidou e para qual empresa. Aceitar exige entrar (W2). */
export function InvitationPreviewPage() {
  const { token = '' } = useParams();
  usePageTitle('Convite');
  const invitation = useInvitationPreview(token);

  if (invitation.isPending) return <Spinner label="Abrindo o convite…" />;
  if (invitation.isError) {
    if (invitation.error instanceof ApiError && invitation.error.code === 'INVALID_TOKEN') {
      return (
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h1 className={css({ textStyle: 'h1' })}>Convite indisponível</h1>
          <Notice tone="danger">Este convite não vale mais. Peça um novo para quem convidou você.</Notice>
        </Card>
      );
    }
    return <ErrorState message={friendlyMessage(invitation.error)} onRetry={() => void invitation.refetch()} />;
  }

  const { organization, role, invitedBy, emailHint, phoneHint, expiresAt } = invitation.data;
  const sentTo = emailHint ?? phoneHint;
  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h1 className={css({ textStyle: 'h1' })}>Você foi convidado</h1>
      <p className={css({ textStyle: 'body' })}>
        <strong>{invitedBy}</strong> convidou você para a empresa <strong>{organization.name}</strong>, como {ROLE_TEXT[role]}.
      </p>
      {sentTo && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Convite enviado para {sentTo}.</p>}
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Vale até {formatDate(expiresAt)}.</p>
    </Card>
  );
}
