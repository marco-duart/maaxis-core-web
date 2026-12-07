import { api, unwrap } from '@/api/client';
import { ApiError, networkError } from '@/api/errors';
import { cropToSquare } from '@/lib/image-crop';

/** Mensagens de envio de imagem para o `reportError` (o Core responde 503 quando o Cloudinary não está configurado). */
export const IMAGE_ERRORS = { SERVICE_UNAVAILABLE: 'O envio de imagens está indisponível agora.', HTTP_ERROR: 'Não deu para enviar a imagem. Tente de novo.' } as const;

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Envia uma imagem ao Cloudinary com a assinatura do Core (o segredo nunca sai do servidor): pede a assinatura, recorta em
 * quadrado e envia direto. `target` decide a pasta (`org-logo` → maaxis/orgs, `avatar` → maaxis/avatars).
 */
export async function uploadImage(file: File, target: 'org-logo' | 'avatar'): Promise<UploadedImage> {
  const signature = await unwrap(api.POST('/api/v1/uploads/cloudinary-signature', { body: { target } }));
  const blob = await cropToSquare(file);
  const form = new FormData();
  form.set('file', blob, 'imagem.jpg');
  form.set('api_key', signature.apiKey);
  form.set('timestamp', String(signature.timestamp));
  form.set('folder', signature.folder);
  form.set('signature', signature.signature);

  let response: Response;
  try {
    response = await fetch(signature.uploadUrl, { method: 'POST', body: form });
  } catch {
    throw networkError();
  }
  const body: unknown = await response.json().catch(() => null);
  const result = typeof body === 'object' && body !== null ? (body as { secure_url?: unknown; public_id?: unknown }) : {};
  if (!response.ok || typeof result.secure_url !== 'string' || typeof result.public_id !== 'string') {
    throw new ApiError({ status: response.status, code: 'HTTP_ERROR', message: 'Falha no envio da imagem.' });
  }
  return { url: result.secure_url, publicId: result.public_id };
}
