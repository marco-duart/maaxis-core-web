import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { css } from 'styled-system/css';
import { api, unwrap } from '@/api/client';
import { friendlyMessage } from '@/api/messages';
import { APPS } from '@/config/app-list';
import { Badge } from '@/design-system/Badge';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { ErrorState } from '@/design-system/EmptyState';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { PageHeader } from '@/design-system/PageHeader';
import { Spinner } from '@/design-system/Spinner';
import { usePageTitle } from '@/lib/usePageTitle';
import { OpenSessionDialog, type TargetOrg } from './OpenSessionDialog';
import { OpenSessions } from './OpenSessions';

const MIN = 2;
const STATUS_TEXT: Record<string, string> = { SUSPENDED: 'Suspensa', DELETED: 'Excluída' };

/** `/equipe-maaxis` — a equipe Maaxis busca uma empresa e abre ou encerra a sessão de suporte (§5.8). */
export function SupportDeskPage() {
  usePageTitle('Equipe Maaxis');
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [target, setTarget] = useState<TargetOrg | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const results = useQuery({
    queryKey: ['support', 'orgs', term],
    queryFn: async () => (await unwrap(api.GET('/api/v1/support/orgs', { params: { query: { q: term } } }))).items,
    enabled: term.length >= MIN,
  });

  const search = (event: FormEvent) => {
    event.preventDefault();
    const q = text.trim();
    if (q.length < MIN) return setHint(`Digite pelo menos ${MIN} letras.`);
    setHint(null);
    setTerm(q);
  };

  return (
    <>
      <PageHeader title="Equipe Maaxis" subtitle="Abra uma sessão para ajudar uma empresa. O dono vê tudo o que você fizer aqui." />
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '8', maxW: '720px' })}>
        <OpenSessions />
        <section aria-labelledby="buscar" className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
          <h2 id="buscar" className={css({ textStyle: 'h2' })}>
            Buscar empresa
          </h2>
          <form onSubmit={search} noValidate role="search" className={css({ display: 'flex', gap: '2', alignItems: 'flex-end', flexWrap: 'wrap' })}>
            <div className={css({ flex: '1', minW: '220px' })}>
              <Field label="Nome, CPF/CNPJ ou e-mail do dono" error={hint ?? undefined}>
                <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={100} autoComplete="off" />
              </Field>
            </div>
            <Button type="submit" size="lg">
              <Search size={18} aria-hidden="true" />
              Buscar
            </Button>
          </form>
          {results.isFetching && <Spinner label="Buscando…" />}
          {results.isError && <ErrorState message={friendlyMessage(results.error)} onRetry={() => void results.refetch()} />}
          {results.data && results.data.length === 0 && <p className={css({ textStyle: 'body', color: 'text.muted' })}>Nenhuma empresa encontrada.</p>}
          {results.data && results.data.length > 0 && (
            <ul className={css({ display: 'flex', flexDirection: 'column', gap: '3', listStyle: 'none', p: 0, m: 0 })}>
              {results.data.map((org) => (
                <li key={org.id}>
                  <Card className={css({ display: 'flex', gap: '3', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' })}>
                    <div className={css({ minW: 0 })}>
                      <p className={css({ textStyle: 'label', overflowWrap: 'anywhere' })}>{org.name}</p>
                      <p className={css({ textStyle: 'bodySm', color: 'text.muted', overflowWrap: 'anywhere' })}>
                        Dono: {org.owner ? `${org.owner.name}${org.owner.email ? ` (${org.owner.email})` : ''}` : 'sem dono'}
                      </p>
                      <div className={css({ mt: '2', display: 'flex', gap: '2', flexWrap: 'wrap' })}>
                        {org.status !== 'ACTIVE' && <Badge tone="warning">{STATUS_TEXT[org.status] ?? 'Indisponível'}</Badge>}
                        {org.apps.map((a) => (
                          <Badge key={a} tone="neutral">
                            {APPS.find((app) => app.key === a)?.name ?? a}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    {org.supportAccessAllowed ? (
                      <Button onClick={() => setTarget({ id: org.id, name: org.name })} aria-label={`Abrir sessão em ${org.name}`}>
                        Abrir sessão
                      </Button>
                    ) : (
                      <div className={css({ display: 'flex', flexDirection: 'column', gap: '1', alignItems: 'flex-end' })}>
                        <Button disabled aria-label={`Abrir sessão em ${org.name}`}>
                          Abrir sessão
                        </Button>
                        <span className={css({ textStyle: 'bodySm', color: 'text.muted' })}>O dono não liberou o acesso</span>
                      </div>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <OpenSessionDialog org={target} onClose={() => setTarget(null)} />
    </>
  );
}
