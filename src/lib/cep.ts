import { onlyDigits } from './document';

export const formatCep = (input: string): string => {
  const d = onlyDigits(input).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export interface CepAddress {
  street: string;
  district: string;
  city: string;
  state: string;
}

/**
 * Preenche o endereço pelo ViaCEP (opcional, sem chave). Qualquer falha (CEP que não existe, sem internet, bloqueio do
 * navegador) devolve `null`: a pessoa só digita o endereço à mão. Nunca atrapalha o formulário.
 */
export async function lookupCep(cep: string, fetcher: typeof fetch = (input, init) => fetch(input, init)): Promise<CepAddress | null> {
  const digits = onlyDigits(cep);
  if (digits.length !== 8) return null;
  try {
    const response = await fetcher(`https://viacep.com.br/ws/${digits}/json/`);
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null || (body as { erro?: unknown }).erro) return null;
    const { logradouro, bairro, localidade, uf } = body as Record<string, unknown>;
    const text = (v: unknown): string => (typeof v === 'string' ? v : '');
    return { street: text(logradouro), district: text(bairro), city: text(localidade), state: text(uf).toUpperCase() };
  } catch {
    return null;
  }
}
