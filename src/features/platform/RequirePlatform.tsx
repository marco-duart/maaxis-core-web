import { Outlet } from 'react-router';
import { ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { friendlyMessage } from '@/api/messages';
import { useMe } from '@/features/portal/queries';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { isPlatformStaff } from './platform-role';

/** Guarda de `/equipe-maaxis`: quem não é da equipe Maaxis vê a página 404, como se a rota não existisse. */
export function RequirePlatform() {
  const me = useMe();
  if (me.isPending) return <Spinner label="Carregando…" />;
  if (me.isError) return <ErrorState message={friendlyMessage(me.error)} onRetry={() => void me.refetch()} />;
  return isPlatformStaff(me.data.platformRole) ? <Outlet /> : <NotFoundPage />;
}
