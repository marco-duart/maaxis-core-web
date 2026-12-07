import { useState } from 'react';
import { css } from 'styled-system/css';

interface AppHeaderProps {
  displayName: string;
  logoUrl: string | null;
}

/** Logo do app que pediu a entrada; sem logo (ou se a imagem falhar) vira a inicial do nome, na cor do app. */
export function AppHeader({ displayName, logoUrl }: AppHeaderProps) {
  const [failed, setFailed] = useState(false);
  const showLogo = logoUrl !== null && !failed;
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3', textAlign: 'center' })}>
      {showLogo ? (
        <img src={logoUrl} alt="" width={56} height={56} onError={() => setFailed(true)} className={css({ borderRadius: 'lg', objectFit: 'cover', bg: 'surface.elevated' })} />
      ) : (
        <span aria-hidden="true" className={css({ w: '56px', h: '56px', borderRadius: 'lg', bg: 'brand', color: 'text.onBrand', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'heading', fontWeight: '700', fontSize: '28px' })}>
          {displayName.trim().charAt(0).toUpperCase() || 'M'}
        </span>
      )}
      <h1 className={css({ textStyle: 'h2' })}>Entrar no {displayName} com sua conta Maaxis</h1>
      <p className={css({ textStyle: 'bodySm', color: 'text.muted' })}>A mesma conta serve para o Dita, o MostraAi, o Profyla e o Rasttro.</p>
    </div>
  );
}
