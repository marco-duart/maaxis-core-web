import type { ReactNode } from 'react';
import { css } from 'styled-system/css';
import { Card } from './Card';

/** Bloco de um formulário longo: título do assunto e os campos, num cartão. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <fieldset className={css({ border: 'none', p: 0, m: 0, minW: 0, display: 'flex', flexDirection: 'column', gap: '4' })}>
        <legend className={css({ textStyle: 'h3', mb: '1' })}>{title}</legend>
        {description && <p className={css({ textStyle: 'bodySm', color: 'text.muted', mt: '-2' })}>{description}</p>}
        {children}
      </fieldset>
    </Card>
  );
}
