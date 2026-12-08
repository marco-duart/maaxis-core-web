import { useEffect, useRef, useState, type ReactNode } from 'react';
import { css } from 'styled-system/css';
import { ApiError } from '@/api/errors';
import { friendlyMessage } from '@/api/messages';
import { Button } from '@/design-system/Button';
import { Card } from '@/design-system/Card';
import { Spinner } from '@/design-system/Spinner';
import { formatDateTime } from '@/lib/format';
import { formatBRL } from '@/lib/money';
import { useParams } from 'react-router';
import { BoletoResult } from './BoletoResult';
import { PayerForm } from './PayerForm';
import { PixResult } from './PixResult';
import { isNotFound, usePay, usePublicLink } from './queries';
import { useNow, usePolling } from './usePolling';
import type { PayBody, PendingPayment, PublicLink } from '../types';

type Override = PendingPayment | 'processing' | null;

const secondsText = (seconds: number | undefined): string => (seconds && seconds > 60 ? `${Math.ceil(seconds / 60)} minutos` : 'alguns instantes');

/** Mensagem em português para um erro ao gerar o pagamento. Nunca o texto do servidor. */
function describePayError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return `Muitas tentativas, aguarde um pouco (${secondsText(error.retryAfterSeconds)}) e tente de novo.`;
    if (error.code === 'PAYMENTS_NOT_ACTIVE') return 'Este pagamento não está disponível agora. Fale com quem enviou o link.';
    if (error.code === 'INVALID_STATE' || error.code === 'PAYMENTS_IN_PROGRESS') return 'A situação deste link mudou. Atualizamos a página.';
    if (error.code === 'SERVICE_UNAVAILABLE' || error.status === 503) return 'Não foi possível gerar o pagamento agora. Tente de novo em instantes.';
  }
  return friendlyMessage(error);
}

/** Página pública `/pagar/:token`: quem recebeu o link paga por Pix ou boleto, sem login (§5.5.2). */
export function PayPage() {
  const { token = '' } = useParams();
  const link = usePublicLink(token);
  const pay = usePay(token);
  const [override, setOverride] = useState<Override>(null);
  const [dismissed, setDismissed] = useState(false); // "pagar de outra forma" / "gerar um novo": mostra o formulário de novo
  const [checkedNote, setCheckedNote] = useState<string | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const now = useNow();

  const data = link.data;
  const status = data?.status;
  const pendingFromPage = data?.pending;
  const pending: PendingPayment | null = override && override !== 'processing' ? override : !dismissed && pendingFromPage ? pendingFromPage : null;
  const processing = override === 'processing' && !pending;
  const expired = Boolean(pending?.expiresAt && new Date(pending.expiresAt).getTime() <= now);
  const resultKey = pending ? `${pending.method}:${pending.pix?.qrCode ?? pending.boleto?.digitableLine ?? ''}` : processing ? 'processing' : '';

  useEffect(() => {
    document.title = data ? `Pagar ${data.org.name}` : 'Pagamento';
  }, [data]);

  // o foco vai para o resultado (Pix ou boleto) assim que ele aparece, para quem usa leitor de tela ou teclado
  useEffect(() => {
    if (resultKey) resultHeading.current?.focus();
  }, [resultKey]);

  const keepChecking = status === 'ACTIVE' && ((pending?.method === 'PIX' && !expired) || processing);
  const stoppedChecking = usePolling(() => void link.refetch(), { enabled: keepChecking, resetKey: resultKey });

  if (link.isPending) return <Spinner label="Abrindo o pagamento…" />;
  if (link.isError || !data) {
    const error = link.error;
    if (isNotFound(error)) return <Message title="Link não encontrado" text="Confira o endereço com quem enviou o link para você." />;
    if (error instanceof ApiError && error.status === 429) {
      return <Message title="Muitas tentativas, aguarde um pouco" text={`Tente de novo em ${secondsText(error.retryAfterSeconds)}.`} action={<Button onClick={() => void link.refetch()}>Tentar de novo</Button>} />;
    }
    return <Message title="Não foi possível carregar agora" text="Tente de novo em instantes." action={<Button onClick={() => void link.refetch()}>Tentar de novo</Button>} />;
  }

  const finished = (title: string, text: string) => (
    <Frame data={data}>
      <div role="status">
        <h2 tabIndex={-1} ref={resultHeading} className={css({ textStyle: 'h2', outline: 'none' })}>
          {title}
        </h2>
        <p className={css({ textStyle: 'body', color: 'text.muted', mt: '2' })}>{text}</p>
      </div>
    </Frame>
  );

  if (status === 'PAID') return finished('Pagamento recebido. Obrigado!', 'Você não precisa fazer mais nada. Pode fechar esta página.');
  if (status === 'REFUNDED') return finished('Este pagamento foi devolvido', 'O dinheiro volta para a forma de pagamento que você usou.');
  if (status === 'EXPIRED') return finished('Este link venceu', 'Peça um novo link para quem enviou este.');
  if (status === 'CANCELED') return finished('Este link foi cancelado', 'Peça um novo link para quem enviou este.');

  const submit = async (body: PayBody) => {
    try {
      const result = await pay.mutateAsync(body);
      setCheckedNote(null);
      setDismissed(false);
      setOverride(result.pending ?? 'processing');
      if (result.status === 'PROCESSING') void link.refetch();
    } catch (error) {
      if (error instanceof ApiError && (error.code === 'INVALID_STATE' || error.code === 'PAYMENTS_IN_PROGRESS')) void link.refetch(); // o link mudou de situação: a tela mostra a nova
      if (isNotFound(error)) void link.refetch();
      throw error;
    } finally {
      pay.reset();
    }
  };

  const checkNow = async () => {
    const result = await link.refetch();
    if (result.data?.status === 'ACTIVE') setCheckedNote('Ainda não recebemos o pagamento. Se você já pagou, pode levar alguns instantes: toque de novo daqui a pouco.');
  };

  const showForm = !pending && !processing;

  return (
    <Frame data={data}>
      {processing && (
        <div role="status" aria-live="polite" className={css({ display: 'flex', flexDirection: 'column', gap: '3' })}>
          <h2 ref={resultHeading} tabIndex={-1} className={css({ textStyle: 'h2', outline: 'none' })}>
            Estamos gerando o seu pagamento…
          </h2>
          <p className={css({ textStyle: 'body', color: 'text.muted' })}>{stoppedChecking ? 'Está demorando mais que o normal. Toque em “Conferir de novo” em instantes.' : 'Isto leva alguns segundos. Não precisa sair desta página.'}</p>
          <div>
            <Button variant="secondary" onClick={() => void checkNow()} loading={link.isFetching}>
              Conferir de novo
            </Button>
          </div>
        </div>
      )}

      {pending && (
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
          {pending.method === 'PIX' && pending.pix ? (
            <PixResult ref={resultHeading} qrCode={pending.pix.qrCode} qrCodeImageBase64={pending.pix.qrCodeImageBase64} expiresAt={pending.expiresAt} expired={expired} />
          ) : (
            <BoletoResult ref={resultHeading} digitableLine={pending.boleto?.digitableLine} barcode={pending.boleto?.barcode} pdfUrl={pending.boleto?.pdfUrl} dueDate={pending.boleto?.dueDate} />
          )}
          {!expired && (
            <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
              <Button variant="secondary" onClick={() => void checkNow()} loading={link.isFetching}>
                Já paguei
              </Button>
              <p role="status" aria-live="polite" className={css({ textStyle: 'bodySm', color: 'text.muted', minH: '21px' })}>
                {checkedNote ?? (stoppedChecking ? 'Paramos de conferir sozinhos. Depois de pagar, toque em “Já paguei”.' : pending.method === 'PIX' ? 'Conferimos sozinhos se o Pix caiu. Esta página muda quando o pagamento chegar.' : '')}
              </p>
            </div>
          )}
          {data.methods.length > 1 || expired ? (
            <div>
              <Button variant="ghost" onClick={() => { setDismissed(true); setOverride(null); setCheckedNote(null); }}>
                {expired ? 'Gerar um novo pagamento' : 'Pagar de outra forma'}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      {showForm && <PayerForm methods={data.methods} onSubmit={submit} describeError={describePayError} />}
    </Frame>
  );
}

/** Cabeçalho do pagamento: logo e nome da empresa, descrição, valor e validade. */
function Frame({ data, children }: { data: PublicLink; children: ReactNode }) {
  const logo = data.org.logoUrl && data.org.logoUrl.startsWith('https://') ? data.org.logoUrl : null;
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '5' })}>
      <header className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
        {logo && <img src={logo} alt="" width={56} height={56} referrerPolicy="no-referrer" className={css({ w: '56px', h: '56px', borderRadius: 'md', objectFit: 'cover', flexShrink: 0 })} />}
        <div className={css({ minW: 0 })}>
          <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Você está pagando para</p>
          <h1 className={css({ textStyle: 'h1', fontSize: '24px', lineHeight: '30px', overflowWrap: 'anywhere' })}>{data.org.name}</h1>
        </div>
      </header>
      <Card className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
        <p className={css({ textStyle: 'body', overflowWrap: 'anywhere' })}>{data.description}</p>
        <p className={css({ textStyle: 'h1', fontSize: '32px', lineHeight: '38px' })}>{formatBRL(data.amountCents)}</p>
        {data.status === 'ACTIVE' && <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Link válido até {formatDateTime(data.expiresAt)}.</p>}
      </Card>
      <Card>{children}</Card>
    </div>
  );
}

function Message({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', textAlign: 'center', alignItems: 'center' })}>
      <h1 role="alert" className={css({ textStyle: 'h2' })}>
        {title}
      </h1>
      <p className={css({ textStyle: 'body', color: 'text.muted' })}>{text}</p>
      {action}
    </Card>
  );
}
