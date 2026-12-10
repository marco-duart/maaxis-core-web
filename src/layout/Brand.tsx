import { css } from 'styled-system/css';

/** Marca "Maaxis": o logo da M.A. Axis (brand/ma-axis-logo-512.png, copiado para public/logo.png) + o nome em Space Grotesk. */
export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2.5' })}>
      {/* Decorativo: o nome ao lado já diz o que é. */}
      <img src="/logo.png" alt="" width={size} height={size} className={css({ display: 'block' })} />
      <span className={css({ fontFamily: 'heading', fontWeight: '700', fontSize: '20px', letterSpacing: '-0.01em' })}>Maaxis</span>
    </span>
  );
}
