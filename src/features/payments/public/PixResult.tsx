import { forwardRef, useState } from 'react';
import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Textarea } from '@/design-system/Input';
import { copyText } from '@/lib/clipboard';
import { formatDateTime } from '@/lib/format';
import { qrImageSource } from './safe';

interface Props {
  qrCode: string;
  qrCodeImageBase64?: string | undefined;
  expiresAt: string | null;
  expired: boolean;
}

/** Pix: QR Code (se o servidor mandou a imagem), o código copia-e-cola e até quando vale. O foco chega no título quando o Pix aparece. */
export const PixResult = forwardRef<HTMLHeadingElement, Props>(function PixResult({ qrCode, qrCodeImageBase64, expiresAt, expired }, headingRef) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const image = qrImageSource(qrCodeImageBase64);

  const copy = async () => setCopied((await copyText(qrCode)) ? 'ok' : 'fail');

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h2 ref={headingRef} tabIndex={-1} className={css({ textStyle: 'h2', outline: 'none' })}>
        Pague com Pix
      </h2>
      {expired ? (
        <p role="status" className={css({ textStyle: 'body', color: 'warning' })}>
          Este Pix venceu. Gere um novo para pagar.
        </p>
      ) : (
        <>
          {expiresAt && <p className={css({ textStyle: 'body', color: 'text.muted' })}>Este Pix vale até {formatDateTime(expiresAt)}.</p>}
          {image ? (
            <img src={image} alt="QR Code do Pix. Aponte a câmera do aplicativo do seu banco para ele." width={240} height={240} className={css({ alignSelf: 'center', bg: 'white', p: '3', borderRadius: 'md', maxW: '100%', h: 'auto' })} />
          ) : (
            <p className={css({ textStyle: 'body', color: 'text.muted' })}>No aplicativo do seu banco, escolha pagar com Pix “copia e cola” e cole o código abaixo.</p>
          )}
          <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
            <Field label="Pix copia e cola">
              <Textarea readOnly rows={4} value={qrCode} onFocus={(e) => e.currentTarget.select()} className={css({ fontFamily: 'mono', fontSize: '13px', overflowWrap: 'anywhere' })} />
            </Field>
            <Button onClick={() => void copy()}>Copiar código Pix</Button>
            <p role="status" className={css({ textStyle: 'bodySm', color: copied === 'fail' ? 'danger' : 'success', minH: '21px' })}>
              {copied === 'ok' && 'Código copiado. Agora é só colar no aplicativo do seu banco.'}
              {copied === 'fail' && 'Não deu para copiar. Toque no código, selecione e copie.'}
            </p>
          </div>
        </>
      )}
    </div>
  );
});
