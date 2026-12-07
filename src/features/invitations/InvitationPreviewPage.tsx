import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { useAuth } from '@/auth/auth-context';
import { setFlash } from '@/auth/flash';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Notice } from '@/design-system/Notice';
import { Spinner } from '@/design-system/Spinner';
import { APPS } from '@/config/app-list';
import { keys, useMyOrgs } from '@/features/portal/queries';
import { formatDate } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import { useInvitationPreview } from './queries';

const ROLE_TEXT = { ADMIN: 'administrador', MEMBER: 'membro' } as const;
const GONE = 'Este convite não vale mais. Peça um novo para quem convidou você.';

/** `/convite/:token` — quem recebeu o link vê quem convidou e para qual empresa, entra e aceita (§4.2). */
export function InvitationPreviewPage() {
  const { token = '' } = useParams();
  usePageTitle('Convite');
  const { status, service } = useAuth();
  const queryClient = useQueryClient();
  const invitation = useInvitationPreview(token);
  const [acceptedOrg, setAcceptedOrg] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ code: string; message: string } | null>(null);
  const accept = useMutation({ mutationFn: () => unwrap(api.POST('/api/v1/invitations/{token}/accept', { params: { path: { token } } })) });

  if (acceptedOrg !== null) return <Accepted orgId={acceptedOrg} />;
  if (invitation.isPending) return <Spinner label="Abrindo o convite…" />;
  if (invitation.isError) {
    if (invitation.error instanceof ApiError && invitation.error.code === 'INVALID_TOKEN') {
      return (
        <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h1 className={css({ textStyle: 'h1' })}>Convite indisponível</h1>
          <Notice tone="danger">{GONE}</Notice>
        </Card>
      );
    }
    return <ErrorState message={friendlyMessage(invitation.error)} onRetry={() => void invitation.refetch()} />;
  }

  const { organization, role, invitedBy, emailHint, phoneHint, expiresAt } = invitation.data;
  const sentTo = emailHint ?? phoneHint;
  const here = `/convite/${token}`;

  const doAccept = async () => {
    setProblem(null);
    try {
      const result = await accept.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: keys.orgs });
      setAcceptedOrg(result.orgId);
    } catch (error) {
      setProblem({
        code: error instanceof ApiError ? error.code : 'HTTP_ERROR',
        message: friendlyMessage(error, {
          FORBIDDEN: 'Este convite foi enviado para outro e-mail. Entre com o e-mail que recebeu o convite.',
          EMAIL_NOT_VERIFIED: 'Confirme o seu e-mail para aceitar. Mandamos o link quando você criou a conta.',
          INVALID_TOKEN: GONE,
          PLAN_LIMIT: 'A empresa chegou ao limite de pessoas do plano gratuito. Avise quem convidou você.',
        }),
      });
    }
  };

  const switchAccount = () => {
    setFlash({ returnTo: here });
    void service.logout();
  };

  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h1 className={css({ textStyle: 'h1' })}>Você foi convidado</h1>
      <p className={css({ textStyle: 'body' })}>
        <strong>{invitedBy}</strong> convidou você para a empresa <strong>{organization.name}</strong>, como {ROLE_TEXT[role]}.
      </p>
      {sentTo && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Convite enviado para {sentTo}.</p>}
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Vale até {formatDate(expiresAt)}.</p>

      {problem && <Notice tone="danger">{problem.message}</Notice>}
      {problem?.code === 'FORBIDDEN' && (
        <Button variant="secondary" size="lg" fullWidth onClick={switchAccount}>
          Sair e entrar com outra conta
        </Button>
      )}

      {status === 'in' && !problem && (
        <Button size="lg" fullWidth onClick={() => void doAccept()} loading={accept.isPending}>
          Aceitar convite
        </Button>
      )}
      {status === 'in' && problem && problem.code !== 'FORBIDDEN' && problem.code !== 'INVALID_TOKEN' && (
        <Button size="lg" fullWidth onClick={() => void doAccept()} loading={accept.isPending}>
          Tentar de novo
        </Button>
      )}
      {status === 'out' && (
        <>
          <Button size="lg" fullWidth onClick={() => void service.login(here)}>
            Entrar para aceitar
          </Button>
          <Button variant="secondary" size="lg" fullWidth onClick={() => void service.signup(here)}>
            Ainda não tenho conta
          </Button>
        </>
      )}
      {status === 'loading' && <Spinner label="Verificando a sua conta…" />}
    </Card>
  );
}

/** "Pronto! Você já pode abrir: [Dita] [MostraAi]": só os apps que a pessoa pode usar nesta empresa. */
function Accepted({ orgId }: { orgId: string }) {
  usePageTitle('Convite aceito');
  const orgs = useMyOrgs();
  const item = orgs.data?.find((i) => i.organization.id === orgId);
  const active = item?.organization.apps.filter((a) => a.status === 'ACTIVE').map((a) => a.app) ?? [];
  const allowed = item?.membership.role === 'MEMBER' ? active.filter((a) => (item.membership.appRoles[a] ?? '') !== '') : active;
  const apps = APPS.filter((a) => (allowed as string[]).includes(a.key));

  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h1 className={css({ textStyle: 'h1' })}>Pronto!</h1>
      <Notice tone="success">
        Você agora faz parte {item ? <>da empresa <strong>{item.organization.name}</strong></> : 'da empresa'}.
      </Notice>
      {apps.length > 0 ? (
        <>
          <p className={css({ textStyle: 'body' })}>Você já pode abrir:</p>
          <ul className={css({ display: 'flex', gap: '3', flexWrap: 'wrap', listStyle: 'none', p: 0, m: 0 })}>
            {apps.map((app) => (
              <li key={app.key}>
                <a href={app.webUrl} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', gap: '2', minH: '48px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } })}>
                  <img src={app.icon} alt="" width={24} height={24} className={css({ borderRadius: 'md' })} />
                  {app.name}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={css({ textStyle: 'body', color: 'text.muted' })}>Quem convidou você ainda vai liberar os aplicativos. Assim que liberar, eles aparecem na sua conta.</p>
      )}
      <Link to="/" className={css({ textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '600', minH: '44px', display: 'inline-flex', alignItems: 'center' })}>
        Ver a minha conta
      </Link>
    </Card>
  );
}
