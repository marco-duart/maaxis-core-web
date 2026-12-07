import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { css } from 'styled-system/css';
import { Card } from './Card';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  width?: string;
}

export function Dialog({ open, onClose, title, description, children, footer, width = '520px' }: DialogProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  // `onClose` costuma ser uma função nova a cada renderização do pai. Se o efeito dependesse dela, cada renderização
  // (ex.: o erro de um campo sumindo enquanto a pessoa digita) devolveria o foco para o painel e a digitação se perderia.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div role="presentation" onMouseDown={onClose} className={css({ position: 'fixed', inset: 0, bg: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', p: '4', zIndex: 1000 })}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={(e) => e.stopPropagation()} className={css({ width: '100%', maxH: '92vh', overflowY: 'auto', outline: 'none' })} style={{ maxWidth: width }}>
        <Card>
          <div className={css({ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '3', mb: '4' })}>
            <div>
              <h2 id={titleId} className={css({ textStyle: 'h2' })}>
                {title}
              </h2>
              {description && <p className={css({ textStyle: 'body', color: 'text.muted', mt: '1' })}>{description}</p>}
            </div>
            <button aria-label="Fechar" onClick={onClose} className={css({ color: 'text.muted', _hover: { color: 'text' }, cursor: 'pointer', minW: '44px', minH: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' })}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {children}
          {footer && <div className={css({ display: 'flex', justifyContent: 'flex-end', gap: '2', mt: '6', flexWrap: 'wrap' })}>{footer}</div>}
        </Card>
      </div>
    </div>,
    document.body,
  );
}
