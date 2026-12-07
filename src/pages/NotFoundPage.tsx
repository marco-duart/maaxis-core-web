import { Link } from 'react-router';
import { css } from 'styled-system/css';
import { EmptyState } from '@/design-system/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      headingLevel={1}
      title="Página não encontrada"
      description="O endereço que você abriu não existe ou foi trocado."
      action={
        <Link to="/" className={css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '44px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600' })}>
          Voltar para o início
        </Link>
      }
    />
  );
}
