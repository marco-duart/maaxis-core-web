import { css } from 'styled-system/css';
import { passwordStrength } from '@/lib/password';

const TONE = ['danger', 'warning', 'info', 'success'] as const;

/** Barra de 3 passos + texto ("Senha fraca"): o texto garante que ninguém dependa só da cor. Só orientativo. */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  if (password.length === 0) return null;
  return (
    <div className={css({ display: 'flex', alignItems: 'center', gap: '3' })} aria-live="polite">
      <div aria-hidden="true" className={css({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1', flex: '1' })}>
        {[1, 2, 3].map((step) => (
          <span key={step} className={css({ h: '6px', borderRadius: 'full', bg: 'border.strong', opacity: step <= score ? 1 : 0.35 })} style={step <= score ? { background: `var(--colors-${TONE[score]})`, opacity: 1 } : undefined} />
        ))}
      </div>
      <span className={css({ textStyle: 'bodySm', color: 'text.muted', minW: '96px', textAlign: 'right' })}>{label}</span>
    </div>
  );
}
