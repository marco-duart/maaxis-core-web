import { X } from 'lucide-react';
import { css } from 'styled-system/css';
import { useToastStore } from '@/stores/toast.store';

const tone = { success: 'success', danger: 'danger', info: 'info', warning: 'warning' } as const;

export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  return (
    <div aria-live="polite" className={css({ position: 'fixed', bottom: '4', right: '4', left: { base: '4', sm: 'auto' }, display: 'flex', flexDirection: 'column', gap: '2', zIndex: 2000 })}>
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={css({ display: 'flex', alignItems: 'flex-start', gap: '3', px: '4', py: '3', bg: 'surface.elevated', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border', borderLeftWidth: '4px', borderRadius: 'md', boxShadow: 'card', textStyle: 'body', maxW: '440px' })}
          style={{ borderLeftColor: `var(--colors-${tone[t.tone]})` }}
        >
          <span style={{ flex: 1 }}>{t.message}</span>
          <button aria-label="Fechar aviso" onClick={() => dismiss(t.id)} className={css({ color: 'text.muted', cursor: 'pointer', minW: '32px', minH: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' })}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
