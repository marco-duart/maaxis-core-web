import { EmptyState } from '@/design-system/EmptyState';
import { friendlyMessage } from '@/api/messages';
import { ApiError } from '@/api/errors';

/** Sem botão: a pessoa precisa voltar ao app e tocar em Entrar de novo (um novo link só nasce lá). */
export function ExpiredNotice() {
  const message = friendlyMessage(new ApiError({ status: 410, code: 'INTERACTION_EXPIRED', message: '' }));
  return <EmptyState headingLevel={1} title="Link de entrada expirado" description={message} />;
}
