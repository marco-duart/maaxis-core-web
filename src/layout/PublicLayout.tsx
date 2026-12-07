import { Outlet } from 'react-router';
import { css } from 'styled-system/css';
import { Brand } from './Brand';
import { SkipLink } from './SkipLink';
import { ThemeToggle } from './ThemeToggle';

/** Telas sem login (entrar, criar conta, esqueci a senha, convite): uma coluna estreita, boa em 360 px. */
export function PublicLayout() {
  return (
    <div className={css({ minH: '100dvh', display: 'flex', flexDirection: 'column' })}>
      <SkipLink />
      <header className={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: { base: '4', sm: '8' }, py: '3' })}>
        <Brand />
        <ThemeToggle />
      </header>
      <main id="conteudo" tabIndex={-1} className={css({ flex: '1', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', px: '4', pt: { base: '4', sm: '10' }, pb: '10', outline: 'none' })}>
        <div className={css({ width: '100%', maxW: '460px' })}>
          <Outlet />
        </div>
      </main>
      <footer className={css({ textAlign: 'center', textStyle: 'bodySm', color: 'text.muted', px: '4', py: '5' })}>Uma conta só para o Dita, o MostraAi, o Profyla e o Rasttro.</footer>
    </div>
  );
}
