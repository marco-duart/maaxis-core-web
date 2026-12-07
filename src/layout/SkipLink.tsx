import { css } from 'styled-system/css';

/** Primeiro item da página para quem navega por teclado: pula direto para o conteúdo. */
export function SkipLink() {
  return (
    <a
      href="#conteudo"
      className={css({ position: 'absolute', left: '-9999px', top: '0', zIndex: 3000, bg: 'brand', color: 'text.onBrand', px: '4', py: '3', borderRadius: 'md', fontWeight: '600', _focus: { left: '4', top: '4' } })}
    >
      Ir para o conteúdo
    </a>
  );
}
