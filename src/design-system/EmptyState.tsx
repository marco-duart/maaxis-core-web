import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Nível do título: 1 quando o estado ocupa a página inteira (404, tela vazia), 2 dentro de uma tela que já tem título. */
  headingLevel?: 1 | 2;
}

export function EmptyState({ title, description, action, headingLevel = 2 }: EmptyStateProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className={css({ textAlign: 'center', p: '10', color: 'text.muted', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3' })}>
      <Heading className={css({ textStyle: 'h2', color: 'text' })}>{title}</Heading>
      {description && <p className={css({ textStyle: 'body', maxW: '460px' })}>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className={css({ p: '5', bg: 'danger.soft', color: 'danger', borderRadius: 'md', textStyle: 'body', display: 'flex', gap: '3', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' })}>
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className={css({ textDecoration: 'underline', cursor: 'pointer', fontWeight: '600', minH: '44px', px: '2' })}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}
