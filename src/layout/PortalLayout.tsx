import { LogOut } from 'lucide-react';
import { Outlet } from 'react-router';
import { css } from 'styled-system/css';
import { useAuth } from '@/auth/auth-context';
import { setFlash } from '@/auth/flash';
import { Button } from '@/design-system/Button';
import { NavTabs } from '@/design-system/NavTabs';
import { isPlatformStaff } from '@/features/platform/platform-role';
import { useMe } from '@/features/portal/queries';
import { Brand } from './Brand';
import { SkipLink } from './SkipLink';
import { ThemeToggle } from './ThemeToggle';

const MENU = [
  { to: '/', label: 'Início', end: true },
  { to: '/perfil', label: 'Perfil' },
  { to: '/seguranca', label: 'Segurança' },
  { to: '/privacidade', label: 'Privacidade' },
] as const;
const STAFF_ITEM = { to: '/equipe-maaxis', label: 'Equipe Maaxis' } as const;

/** Telas da pessoa logada: marca, menu, quem está logado e "Sair". */
export function PortalLayout() {
  const { service } = useAuth();
  const me = useMe();

  const signOut = () => {
    setFlash({ message: 'saiu' });
    void service.logout();
  };

  return (
    <div className={css({ minH: '100dvh', display: 'flex', flexDirection: 'column' })}>
      <SkipLink />
      <header className={css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3', px: { base: '4', sm: '8' }, py: '3' })}>
        <Brand />
        <div className={css({ display: 'flex', alignItems: 'center', gap: '2', minW: 0 })}>
          {me.data && (
            <span className={css({ textStyle: 'bodySm', color: 'text.muted', display: { base: 'none', sm: 'block' }, maxW: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })}>{me.data.name}</span>
          )}
          <ThemeToggle />
          <Button variant="secondary" onClick={signOut} aria-label="Sair da conta">
            <LogOut size={18} aria-hidden="true" />
            Sair
          </Button>
        </div>
      </header>
      <div className={css({ width: '100%', maxW: '1100px', mx: 'auto', px: { base: '4', sm: '8' } })}>
        <NavTabs items={me.data && isPlatformStaff(me.data.platformRole) ? [...MENU, STAFF_ITEM] : MENU} label="Menu principal" />
      </div>
      <main id="conteudo" tabIndex={-1} className={css({ flex: '1', width: '100%', maxW: '1100px', mx: 'auto', px: { base: '4', sm: '8' }, pb: '10', outline: 'none' })}>
        <Outlet />
      </main>
    </div>
  );
}
