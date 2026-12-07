/** Retângulo do recorte quadrado centralizado de uma imagem `width × height`. */
export function squareCrop(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(width, height);
  return { x: Math.round((width - size) / 2), y: Math.round((height - size) / 2), size };
}

/**
 * Recorta a imagem em quadrado (centro) e reduz para no máximo `maxSize` px, em JPEG. Logo e foto de perfil são sempre
 * quadradas; recortar aqui poupa envio e deixa a prévia igual ao que fica salvo.
 */
export async function cropToSquare(file: File, maxSize = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { x, y, size } = squareCrop(bitmap.width, bitmap.height);
  const target = Math.min(size, maxSize);
  const canvas = document.createElement('canvas');
  canvas.width = target;
  canvas.height = target;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('O navegador não conseguiu preparar a imagem.');
  context.drawImage(bitmap, x, y, size, size, 0, 0, target, target);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Não deu para preparar a imagem.'))), 'image/jpeg', 0.9));
}
