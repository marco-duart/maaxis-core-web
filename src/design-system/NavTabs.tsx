import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { css } from 'styled-system/css';

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  /** Selo pequeno ao lado do nome (ex.: "Suporte Axis"). */
  badge?: string;
}

const link = css({
  display: 'inline-flex',
  alignItems: 'center',
  minH: '44px',
  px: '3',
  fontWeight: '600',
  color: 'text.muted',
  whiteSpace: 'nowrap',
  borderBottomWidth: '3px',
  borderBottomStyle: 'solid',
  borderBottomColor: 'transparent',
  _hover: { color: 'text' },
  '&[aria-current=page]': { color: 'text', borderBottomColor: 'brand' },
});

const tag = css({ ml: '2', px: '2', borderRadius: 'full', fontSize: '12px', lineHeight: '20px', fontWeight: '600', bg: 'brand.soft', color: 'brand.text' });

/** Menu horizontal que rola de lado em telas pequenas (só o menu rola, a página não). */
export function NavTabs({ items, label }: { items: readonly NavItem[]; label: string }) {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // em tela estreita a aba escolhida pode estar fora da vista: leva o menu até ela (só o menu rola, não a página)
  useEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>('[aria-current=page]');
    const box = nav.current;
    if (!current || !box) return;
    const left = current.offsetLeft - 16;
    const right = current.offsetLeft + current.offsetWidth + 16;
    if (left < box.scrollLeft) box.scrollLeft = Math.max(0, left);
    else if (right > box.scrollLeft + box.clientWidth) box.scrollLeft = right - box.clientWidth;
  }, [pathname]);
  return (
    <nav ref={nav} aria-label={label} className={css({ overflowX: 'auto', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: 'border', mb: '6' })}>
      <ul className={css({ display: 'flex', gap: '1', listStyle: 'none', p: 0, m: 0 })}>
        {items.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end ?? false} className={link}>
              {item.label}
              {item.badge && <span className={tag}>{item.badge}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
