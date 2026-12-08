import { forwardRef, useState } from 'react';
import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { Field } from '@/design-system/Field';
import { Input } from '@/design-system/Input';
import { copyText } from '@/lib/clipboard';
import { formatDateOnly } from '@/lib/format';
import { safeHttpsUrl } from './safe';

interface Props {
  digitableLine?: string | undefined;
  barcode?: string | undefined;
  pdfUrl?: string | undefined;
  dueDate?: string | undefined;
}

/** Boleto: linha digitável com "Copiar", código de barras, vencimento e o PDF. */
export const BoletoResult = forwardRef<HTMLHeadingElement, Props>(function BoletoResult({ digitableLine, barcode, pdfUrl, dueDate }, headingRef) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const pdf = safeHttpsUrl(pdfUrl);

  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '4' })}>
      <h2 ref={headingRef} tabIndex={-1} className={css({ textStyle: 'h2', outline: 'none' })}>
        Pague com boleto
      </h2>
      {dueDate && <p className={css({ textStyle: 'body', color: 'text.muted' })}>Vence em {formatDateOnly(dueDate)}. A confirmação do pagamento pode levar alguns dias úteis.</p>}
      {digitableLine && (
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
          <Field label="Linha digitável">
            <Input readOnly value={digitableLine} onFocus={(e) => e.currentTarget.select()} className={css({ fontFamily: 'mono', fontSize: '14px' })} />
          </Field>
          <Button
            onClick={() => {
              void copyText(digitableLine).then((ok) => setCopied(ok ? 'ok' : 'fail'));
            }}
          >
            Copiar linha digitável
          </Button>
          <p role="status" className={css({ textStyle: 'bodySm', color: copied === 'fail' ? 'danger' : 'success', minH: '21px' })}>
            {copied === 'ok' && 'Linha copiada. Cole no aplicativo do seu banco.'}
            {copied === 'fail' && 'Não deu para copiar. Toque na linha, selecione e copie.'}
          </p>
        </div>
      )}
      {barcode && (
        <Field label="Código de barras">
          <Input readOnly value={barcode} onFocus={(e) => e.currentTarget.select()} className={css({ fontFamily: 'mono', fontSize: '14px' })} />
        </Field>
      )}
      {pdf && (
        <a href={pdf} target="_blank" rel="noopener noreferrer" className={css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minH: '48px', px: '5', borderRadius: 'md', bg: 'surface.elevated', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', fontWeight: '600', color: 'text', _hover: { borderColor: 'brand' } })}>
          Abrir boleto (PDF)
        </a>
      )}
    </div>
  );
});
