/**
 * Copia um texto para a área de transferência. Usa a Clipboard API (só em página segura e com permissão) e, se ela
 * faltar ou recusar, cai no `execCommand('copy')` com um campo escondido. Devolve `false` quando nada deu certo
 * (a tela então pede para a pessoa selecionar e copiar à mão). O texto nunca é guardado nem registrado em log.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // cai no plano B abaixo
  }
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.setAttribute('aria-hidden', 'true');
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(field);
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  field.select();
  field.setSelectionRange(0, text.length);
  const copy = (): boolean => {
    try {
      return typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch {
      return false;
    }
  };
  const done = copy();
  field.remove();
  active?.focus();
  return done;
}
