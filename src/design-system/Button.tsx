import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import type { RecipeVariantProps } from 'styled-system/css';
import { button } from 'styled-system/recipes';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & RecipeVariantProps<typeof button> & { loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ variant, size, fullWidth, loading, disabled, className, children, type = 'button', ...rest }, ref) => (
  <button ref={ref} type={type} className={button({ variant, size, fullWidth }) + (className ? ` ${className}` : '')} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
    {loading && <Loader2 size={16} aria-hidden="true" style={{ animation: 'spin 0.8s linear infinite' }} />}
    {children}
  </button>
));
Button.displayName = 'Button';
