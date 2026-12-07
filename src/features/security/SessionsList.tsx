import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import type { operations } from '@/api/schema';
import { useAuth } from '@/auth/auth-context';
import { setFlash } from '@/auth/flash';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ConfirmDialog } from '@/design-system/ConfirmDialog';
import { ErrorState } from '@/design-system/EmptyState';
import { Spinner } from '@/design-system/Spinner';
import { keys } from '@/features/portal/queries';
import { formatDateTime } from '@/lib/format';
import { reportError } from '@/lib/report-error';
import { toast } from '@/stores/toast.store';

type Session = operations['getMeSessions']['responses'][200]['content']['application/json']['items'][number];

/** Aparelhos conectados: cada entrada em um app/navegador. Encerrar a deste aparelho é sair do portal. */
export function SessionsList() {
  const { service } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ending, setEnding] = useState<Session | null>(null);
  const sessions = useQuery({ queryKey: keys.sessions, queryFn: async () => (await unwrap(api.GET('/api/v1/me/sessions'))).items });
  const end = useMutation({ mutationFn: (id: string) => unwrap(api.DELETE('/api/v1/me/sessions/{id}', { params: { path: { id } } })) });

  if (sessions.isPending) return <Spinner label="Carregando os aparelhos…" />;
  if (sessions.isError) return <ErrorState message={friendlyMessage(sessions.error)} onRetry={() => void sessions.refetch()} />;

  const confirm = async () => {
    if (!ending) return;
    const target = ending;
    try {
      await end.mutateAsync(target.id);
    } catch (error) {
      setEnding(null);
      return reportError(error);
    }
    setEnding(null);
    if (target.current) {
      // o Core apagou a sessão do portal: sai daqui sem chamar o logout dele de novo
      setFlash({ message: 'saiu' });
      queryClient.clear();
      await service.clearLocalSession();
      navigate('/entrar', { replace: true });
      return;
    }
    toast.success('Pronto. Pode levar até 15 minutos para sair do outro aparelho.');
    await queryClient.invalidateQueries({ queryKey: keys.sessions });
  };

  return (
    <>
      <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
        {sessions.data.map((s) => (
          <li key={s.id}>
            <Card className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', py: '4' })}>
              <div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
                <p className={css({ textStyle: 'label', display: 'flex', gap: '2', alignItems: 'center', flexWrap: 'wrap' })}>
                  {s.app}
                  {s.current && <Badge tone="brand">Este aparelho</Badge>}
                </p>
                <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Entrou em {formatDateTime(s.createdAt)}</p>
                <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Último uso em {formatDateTime(s.lastUsedAt)}</p>
              </div>
              <Button variant="secondary" onClick={() => setEnding(s)} aria-label={`Sair deste aparelho: ${s.app}${s.current ? ' (este aparelho)' : ''}`}>
                Sair deste aparelho
              </Button>
            </Card>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={ending !== null}
        title={ending?.current ? 'Sair da sua conta?' : 'Sair deste aparelho?'}
        description={ending?.current ? 'Você vai sair do portal e precisa entrar de novo.' : 'Pode levar até 15 minutos para sair do outro aparelho.'}
        confirmLabel="Sair"
        destructive
        loading={end.isPending}
        onConfirm={() => void confirm()}
        onClose={() => setEnding(null)}
      />
    </>
  );
}
