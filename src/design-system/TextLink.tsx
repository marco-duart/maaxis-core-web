import type { AnchorHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';
import { css } from 'styled-system/css';

const style = css({ textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', minH: '44px', _hover: { color: 'brand.text' } });

/** Link de texto com área de toque de 44 px (rotas do próprio SPA). */
export function TextLink(props: LinkProps) {
  return <Link {...props} className={style + (props.className ? ` ${props.className}` : '')} />;
}

/** Link de texto para endereço de fora (Termos, Privacidade): abre em outra aba sem perder o formulário. */
export function ExternalLink({ children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...rest} className={css({ textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600' })}>
      {children}
    </a>
  );
}
