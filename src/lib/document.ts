/** CPF e CNPJ: só dígitos, validação pelos dígitos verificadores e máscara. A regra de verdade é do Core; aqui evita o ida e volta. */
export const onlyDigits = (value: string): string => value.replace(/\D/g, '');

const allEqual = (digits: string): boolean => /^(\d)\1+$/.test(digits);

function checkDigit(digits: string, weights: readonly number[]): number {
  const sum = weights.reduce((acc, weight, i) => acc + Number(digits[i]) * weight, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidCpf(input: string): boolean {
  const d = onlyDigits(input);
  if (d.length !== 11 || allEqual(d)) return false;
  return checkDigit(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[9]) && checkDigit(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[10]);
}

export function isValidCnpj(input: string): boolean {
  const d = onlyDigits(input);
  if (d.length !== 14 || allEqual(d)) return false;
  return checkDigit(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[12]) && checkDigit(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[13]);
}

export type DocumentType = 'CPF' | 'CNPJ';

/** 11 dígitos = CPF, 14 = CNPJ; qualquer outra quantidade ainda não dá para saber. */
export const documentTypeOf = (input: string): DocumentType | null => {
  const length = onlyDigits(input).length;
  return length === 11 ? 'CPF' : length === 14 ? 'CNPJ' : null;
};

/** Máscara enquanto digita: `000.000.000-00` até 11 dígitos, `00.000.000/0000-00` acima disso. */
export function formatDocument(input: string): string {
  const d = onlyDigits(input).slice(0, 14);
  if (d.length <= 11) {
    return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}

/** Mensagem de erro para o campo (`null` = vazio ou válido; o documento é opcional). */
export function documentIssue(input: string): string | null {
  const d = onlyDigits(input);
  if (d.length === 0) return null;
  if (d.length === 11) return isValidCpf(d) ? null : 'CPF inválido.';
  if (d.length === 14) return isValidCnpj(d) ? null : 'CNPJ inválido.';
  return 'Digite os 11 números do CPF ou os 14 do CNPJ.';
}
