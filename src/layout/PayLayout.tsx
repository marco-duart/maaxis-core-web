import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { css } from 'styled-system/css';

/** Troca o conteúdo de uma `<meta name>` (criando se faltar) e devolve a função que desfaz. */
function setMeta(name: string, content: string): () => void {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  const created = tag === null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.name = name;
    document.head.appendChild(tag);
  }
  const previous = tag.content;
  tag.content = content;
  return () => {
    if (created) tag.remove();
    else tag.content = previous;
  };
}

/**
 * Página pública de pagamento (`/pagar/:token`): fora do portal, sem menu nem marca de login, sem rastreadores.
 * A URL carrega o segredo do link, por isso a página pede aos buscadores que não a indexem e ao navegador que não
 * mande o endereço dela a ninguém (`Referrer-Policy: no-referrer` por meta, só enquanto esta página estiver aberta).
 */
export function PayLayout() {
  useEffect(() => {
    const undo = [setMeta('robots', 'noindex, nofollow, noarchive'), setMeta('referrer', 'no-referrer')];
    return () => undo.forEach((fn) => fn());
  }, []);

  return (
    <div className={css({ minH: '100dvh', display: 'flex', flexDirection: 'column' })}>
      <main id="conteudo" tabIndex={-1} className={css({ flex: '1', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', px: '4', pt: { base: '6', sm: '12' }, pb: '10', outline: 'none' })}>
        <div className={css({ width: '100%', maxW: '520px' })}>
          <Outlet />
        </div>
      </main>
      <footer className={css({ textAlign: 'center', textStyle: 'bodySm', color: 'text.muted', px: '4', py: '5' })}>Página de pagamento da Maaxis</footer>
    </div>
  );
}
