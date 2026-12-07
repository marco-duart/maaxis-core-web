import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/errors';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { uploadImage } from './upload-image';

vi.mock('@/lib/image-crop', () => ({ cropToSquare: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })) }));

const SIGNATURE = { cloudName: 'maaxis', apiKey: 'key-1', timestamp: 1796000000, folder: 'maaxis/orgs', signature: 'sig-1', uploadUrl: 'https://api.cloudinary.com/v1_1/maaxis/image/upload' };
const file = new File(['img'], 'logo.png', { type: 'image/png' });

afterEach(() => vi.unstubAllGlobals());

/** Mock que também atende o envio direto ao Cloudinary (endereço de fora do Core). */
function withCloudinary(upload: () => Response | Promise<Response>, signature: () => Response = () => jsonResponse(SIGNATURE)) {
  const calls: { url: string; body: unknown }[] = [];
  const core = mockApi({ 'POST /api/v1/uploads/cloudinary-signature': signature });
  const coreFetch = globalThis.fetch;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith('https://api.cloudinary.com')) {
      calls.push({ url, body: init?.body });
      return upload();
    }
    return coreFetch(input, init);
  }));
  return { calls, core };
}

describe('envio de imagem', () => {
  it('assina no Core, envia ao Cloudinary com os campos assinados e devolve endereço e id', async () => {
    const { calls, core } = withCloudinary(() => jsonResponse({ secure_url: 'https://res.cloudinary.com/maaxis/image/upload/logo.jpg', public_id: 'maaxis/orgs/logo' }));
    const result = await uploadImage(file, 'org-logo');
    expect(result).toEqual({ url: 'https://res.cloudinary.com/maaxis/image/upload/logo.jpg', publicId: 'maaxis/orgs/logo' });
    expect(core.calls[0]?.body).toEqual({ target: 'org-logo' });
    const form = calls[0]?.body as FormData;
    expect(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'))).toEqual({ api_key: 'key-1', timestamp: '1796000000', folder: 'maaxis/orgs', signature: 'sig-1' });
    expect(form.get('file')).toBeInstanceOf(Blob);
  });

  it('envio de imagens desligado no Core (503) vira erro com o código do Core', async () => {
    withCloudinary(() => jsonResponse({}), () => problem(503, 'SERVICE_UNAVAILABLE'));
    await expect(uploadImage(file, 'avatar')).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });

  it('o Cloudinary recusar o envio vira erro genérico, sem vazar o texto dele', async () => {
    withCloudinary(() => jsonResponse({ error: { message: 'Invalid Signature' } }, 400));
    const error = await uploadImage(file, 'org-logo').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: 'HTTP_ERROR', message: 'Falha no envio da imagem.' });
  });

  it('sem conexão no envio: erro de rede', async () => {
    withCloudinary(() => Promise.reject(new TypeError('offline')));
    await expect(uploadImage(file, 'org-logo')).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
