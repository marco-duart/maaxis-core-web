/** Só os dígitos de um telefone digitado, sem o `55` do país quando sobra um número com DDD (`+55 62 99999-1234` → `62999991234`). */
export function phoneDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  return digits.length > 11 && digits.startsWith('55') ? digits.slice(2, 13) : digits.slice(0, 11);
}

/** Máscara `(62) 99999-9999` (celular) ou `(62) 9999-9999` (fixo), montada enquanto a pessoa digita. */
export function formatPhone(input: string): string {
  const d = phoneDigits(input);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  if (d.length <= 10) return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
}

/**
 * Valor do campo depois de uma edição. Apagar só a pontuação (o `)` ou o `-`) não muda os dígitos, e a máscara
 * refaria o mesmo texto, deixando a pessoa presa: nesse caso o apagar leva junto o último dígito.
 */
export function nextPhoneValue(typed: string, previous: string): string {
  const erasedPunctuationOnly = typed.length < previous.length && phoneDigits(typed) === phoneDigits(previous);
  const digits = phoneDigits(typed);
  return formatPhone(erasedPunctuationOnly ? digits.slice(0, -1) : digits);
}

/** Vazio é válido (o WhatsApp é opcional). Preenchido precisa de DDD + 8 ou 9 dígitos. */
export function isValidPhone(input: string): boolean {
  const d = phoneDigits(input);
  return d.length === 0 || d.length === 10 || d.length === 11;
}
