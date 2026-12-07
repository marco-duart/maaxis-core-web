/**
 * Recado que atravessa a saída do portal (o logout e o login são redirecionamentos, a memória do React se perde).
 * Vive no sessionStorage: some ao fechar a aba.
 */
export type FlashMessage = 'saiu' | 'senha-trocada' | 'conta-excluida' | 'sessao-terminou';
export interface Flash {
  message?: FlashMessage;
  /** Depois de sair, entrar de novo direto e voltar para cá (ex.: "Sair e entrar com outra conta" no convite). */
  returnTo?: string;
}

const KEY = 'maaxis:flash';

export function setFlash(flash: Flash): void {
  window.sessionStorage.setItem(KEY, JSON.stringify(flash));
}

/** Lê sem apagar: o React em modo estrito monta duas vezes e a segunda leitura precisa ver o mesmo recado. */
export function peekFlash(): Flash | null {
  const raw = window.sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { message, returnTo } = value as { message?: unknown; returnTo?: unknown };
    const flash: Flash = {};
    if (message === 'saiu' || message === 'senha-trocada' || message === 'conta-excluida' || message === 'sessao-terminou') flash.message = message;
    if (typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')) flash.returnTo = returnTo;
    return flash;
  } catch {
    return null;
  }
}

export function clearFlash(): void {
  window.sessionStorage.removeItem(KEY);
}
