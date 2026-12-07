import { friendlyMessage, type MessageOverrides } from '@/api/messages';
import { toast } from '@/stores/toast.store';

/** Mostra o erro da API como aviso na tela, em português (nunca o texto técnico do Core). */
export function reportError(error: unknown, overrides?: MessageOverrides): void {
  toast.error(friendlyMessage(error, overrides));
}
