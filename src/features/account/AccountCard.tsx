import type { ReactNode } from 'react';
import { css } from 'styled-system/css';
import { Card } from '@/design-system/Card';

/** Cartão das telas de conta fora do login: título (h1), explicação curta e o conteúdo. */
export function AccountCard({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
        <h1 className={css({ textStyle: 'h1' })}>{title}</h1>
        {intro && <p className={css({ textStyle: 'body', color: 'text.muted' })}>{intro}</p>}
      </div>
      {children}
    </Card>
  );
}
