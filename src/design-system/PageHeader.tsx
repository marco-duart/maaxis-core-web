import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className={css({ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '4', flexWrap: 'wrap', mb: '6' })}>
      <div className={css({ minW: 0 })}>
        <h1 className={css({ textStyle: 'h1' })}>{title}</h1>
        {subtitle && <div className={css({ textStyle: 'body', color: 'text.muted', mt: '1' })}>{subtitle}</div>}
      </div>
      {actions && <div className={css({ display: 'flex', gap: '2', flexWrap: 'wrap' })}>{actions}</div>}
    </header>
  );
}
