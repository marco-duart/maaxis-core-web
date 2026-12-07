import { useId, type ReactNode } from 'react';
import { css } from 'styled-system/css';

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: ReactNode;
  disabled?: boolean;
}

// O campo de verdade (`role="switch"`) cobre toda a área de toque (64 × 44 px) e fica invisível; a trilha e a bolinha
// são desenhadas ao lado e reagem ao estado dele (marcado, foco do teclado, desabilitado).
const field = css({
  position: 'absolute',
  inset: 0,
  w: '100%',
  h: '100%',
  m: 0,
  opacity: 0,
  cursor: 'pointer',
  zIndex: 1,
  _disabled: { cursor: 'not-allowed' },
  '&:checked + span': { bg: 'brand' },
  '&:checked + span > span': { transform: 'translateX(20px)' },
  '&:focus-visible + span': { outlineWidth: '3px', outlineStyle: 'solid', outlineColor: 'brand', outlineOffset: '2px' },
  '&:disabled + span': { opacity: 0.6 },
});
const track = css({ position: 'absolute', top: '6px', left: '6px', w: '52px', h: '32px', borderRadius: 'full', bg: 'border.strong', transition: 'background-color 150ms' });
const thumb = css({ position: 'absolute', top: '3px', left: '3px', w: '26px', h: '26px', borderRadius: 'full', bg: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.4)', transition: 'transform 150ms' });

/** Chave liga/desliga acessível (`role="switch"`), com área de toque de 44 px. */
export function Switch({ checked, onChange, label, description, disabled }: SwitchProps) {
  const id = useId();
  return (
    <div className={css({ display: 'flex', gap: '3', alignItems: 'flex-start' })}>
      <span className={css({ position: 'relative', display: 'inline-flex', w: '64px', h: '44px', flexShrink: 0 })}>
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} aria-describedby={description ? `${id}-d` : undefined} className={field} />
        <span aria-hidden="true" className={track}>
          <span className={thumb} />
        </span>
      </span>
      <div>
        <label htmlFor={id} className={css({ textStyle: 'label', cursor: disabled ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', minH: '44px' })}>
          {label}
        </label>
        {description && (
          <p id={`${id}-d`} className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
