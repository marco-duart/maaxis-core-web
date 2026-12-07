import { useRef, type KeyboardEvent } from 'react';
import { css } from 'styled-system/css';
import { panelId, tabId } from './tab-ids';

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  /** Prefixo dos ids (liga cada aba ao seu painel: `${idPrefix}-tab-<id>` e `${idPrefix}-panel-<id>`). */
  idPrefix: string;
  label: string;
}

/** Abas no padrão ARIA: setas, Home e End trocam de aba; só a aba escolhida entra na ordem do Tab. */
export function Tabs({ items, value, onChange, idPrefix, label }: TabsProps) {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const go = (index: number) => {
    const target = items[(index + items.length) % items.length];
    if (!target) return;
    onChange(target.id);
    refs.current.get(target.id)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight') go(index + 1);
    else if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <div role="tablist" aria-label={label} className={css({ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '1fr', gap: '1', p: '1', bg: 'surface.elevated', borderRadius: 'lg', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border' })}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) refs.current.set(item.id, el);
              else refs.current.delete(item.id);
            }}
            type="button"
            role="tab"
            id={tabId(idPrefix, item.id)}
            aria-selected={selected}
            aria-controls={panelId(idPrefix, item.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={css({
              minH: '48px',
              borderRadius: 'md',
              fontWeight: '600',
              fontSize: '16px',
              cursor: 'pointer',
              color: 'text.muted',
              _hover: { color: 'text' },
              '&[aria-selected=true]': { bg: 'brand', color: 'text.onBrand' },
            })}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
