import { css } from 'styled-system/css';

/** Marca "Maaxis": o ícone oficial (brand/maaxis-core-icon.svg, copiado para public/) + o nome em Space Grotesk. */
export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2.5' })}>
      {/* Decorativo: o nome ao lado já diz o que é. */}
      <img src="/maaxis-core-icon.svg" alt="" width={size} height={size} className={css({ display: 'block', borderRadius: '22%' })} />
      <span className={css({ fontFamily: 'heading', fontWeight: '700', fontSize: '20px', letterSpacing: '-0.01em' })}>Maaxis</span>
    </span>
  );
}
