import { Loader2 } from 'lucide-react';
import { css } from 'styled-system/css';

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className={css({ display: 'flex', alignItems: 'center', gap: '2', color: 'text.muted', p: '6', justifyContent: 'center' })}>
      <Loader2 size={20} aria-hidden="true" style={{ animation: 'spin 0.8s linear infinite' }} />
      <span className={css({ textStyle: 'body' })}>{label}</span>
    </div>
  );
}
