import { css } from 'styled-system/css';

/** Marca "Maaxis": o mesmo ícone do favicon + o nome em Space Grotesk. */
export function Brand({ size = 28 }: { size?: number }) {
  return (
    <span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2.5' })}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="maaxis-brand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8f94ff" />
            <stop offset="1" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#070914" />
        <path d="M14 46V18h6l12 17 12-17h6v28h-7V30L32 46 21 30v16z" fill="url(#maaxis-brand)" />
      </svg>
      <span className={css({ fontFamily: 'heading', fontWeight: '700', fontSize: '20px', letterSpacing: '-0.01em' })}>Maaxis</span>
    </span>
  );
}
