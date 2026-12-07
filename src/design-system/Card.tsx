import type { HTMLAttributes } from 'react';
import { card } from 'styled-system/recipes';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={card() + (className ? ` ${className}` : '')} {...rest} />;
}
