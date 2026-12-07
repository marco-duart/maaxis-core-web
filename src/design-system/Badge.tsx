import type { ReactNode } from 'react';
import { badge } from 'styled-system/recipes';
import type { RecipeVariantProps } from 'styled-system/css';

export function Badge({ tone, children, title }: RecipeVariantProps<typeof badge> & { children: ReactNode; title?: string }) {
  return (
    <span className={badge({ tone })} title={title}>
      {children}
    </span>
  );
}
