/** Entrega um objeto como arquivo `.json` para a pessoa guardar (o navegador abre "Salvar como"). */
export function saveJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // dá tempo de o navegador começar o download antes de soltar o arquivo da memória
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** `meus-dados-maaxis-2026-12-07.json` */
export const exportFilename = (now: Date = new Date()): string => `meus-dados-maaxis-${now.toISOString().slice(0, 10)}.json`;
