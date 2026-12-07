import { Outlet } from 'react-router';
import { css } from 'styled-system/css';
import { Brand } from './Brand';
import { SkipLink } from './SkipLink';
import { ThemeToggle } from './ThemeToggle';

/** Telas da pessoa logada (portal). Menu, empresa ativa e "Sair" entram no marco W2. */
export function PortalLayout() {
  return (
    <div className={css({ minH: '100dvh', display: 'flex', flexDirection: 'column' })}>
      <SkipLink />
      <header className={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4', px: { base: '4', sm: '8' }, py: '3', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: 'border' })}>
        <Brand />
        <div className={css({ display: 'flex', alignItems: 'center', gap: '2' })}>
          <ThemeToggle />
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className={css({ flex: '1', width: '100%', maxW: '1100px', mx: 'auto', px: { base: '4', sm: '8' }, py: { base: '6', sm: '10' }, outline: 'none' })}>
        <Outlet />
      </main>
    </div>
  );
}
