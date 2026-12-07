import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { css } from 'styled-system/css';
import { Button } from '@/design-system/Button';
import { reportError } from '@/lib/report-error';
import { IMAGE_ERRORS, uploadImage, type UploadedImage } from '@/features/uploads/upload-image';

const MAX_BYTES = 8 * 1024 * 1024;

interface LogoFieldProps {
  name: string;
  url: string | null;
  disabled?: boolean;
  onUploaded: (image: UploadedImage) => void;
}

/** Logo da empresa: escolhe a foto, o navegador recorta em quadrado e envia (com a assinatura do Core). */
export function LogoField({ name, url, disabled, onUploaded }: LogoFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    if (!file.type.startsWith('image/')) return setProblem('Escolha uma foto ou imagem.');
    if (file.size > MAX_BYTES) return setProblem('Escolha uma imagem de até 8 MB.');
    setBusy(true);
    try {
      onUploaded(await uploadImage(file, 'org-logo'));
    } catch (error) {
      reportError(error, IMAGE_ERRORS);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className={css({ display: 'flex', alignItems: 'center', gap: '4', flexWrap: 'wrap' })}>
      {url ? (
        <img src={url} alt={`Logo de ${name}`} width={80} height={80} className={css({ w: '80px', h: '80px', borderRadius: 'lg', objectFit: 'cover', bg: 'surface.elevated' })} />
      ) : (
        <span aria-hidden="true" className={css({ w: '80px', h: '80px', borderRadius: 'lg', bg: 'surface.elevated', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'text.muted' })}>
          <ImagePlus size={28} />
        </span>
      )}
      <div className={css({ display: 'flex', flexDirection: 'column', gap: '2', alignItems: 'flex-start' })}>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void choose(e.target.files?.[0])} aria-label="Escolher a imagem do logo" />
        <Button variant="secondary" disabled={disabled} loading={busy} onClick={() => input.current?.click()}>
          {url ? 'Trocar logo' : 'Escolher logo'}
        </Button>
        <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>A imagem é cortada em quadrado.</p>
        {problem && (
          <p role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}
