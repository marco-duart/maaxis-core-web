/** O QR do Pix vem pronto em base64 (PNG). Só aceita base64 de verdade, para nunca montar um endereço de imagem estranho. */
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_QR_CHARS = 400_000;
export const qrImageSource = (base64: string | undefined): string | null => (base64 && base64.length <= MAX_QR_CHARS && BASE64.test(base64) ? `data:image/png;base64,${base64}` : null);


/** Só endereço `https` abre em nova aba (nada de `javascript:` ou `http:` vindo de fora). */
export function safeHttpsUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

