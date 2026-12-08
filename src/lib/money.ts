/** Dinheiro em reais (pt-BR) e em centavos. A API só fala centavos inteiros; a tela só mostra reais. */
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** `12345` → `R$ 123,45`. */
export const formatBRL = (cents: number): string => brl.format(cents / 100).replace(/\u00a0/g, ' ');

/** Quantos dígitos cabem no campo: o maior valor do link é R$ 100.000,00. */
const MAX_INTEGER_DIGITS = 7;

/**
 * Máscara do campo de valor enquanto a pessoa digita: milhar com ponto, vírgula só para os centavos (no máximo 2).
 * `1500` → `1.500`; `25,5` → `25,5`; `1.234,567` → `1.234,56`. Letras e símbolos somem.
 */
export function maskMoneyInput(input: string): string {
  const comma = input.indexOf(',');
  const rawInteger = (comma === -1 ? input : input.slice(0, comma)).replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
  const integer = rawInteger.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (comma === -1) return integer;
  const decimals = input.slice(comma + 1).replace(/\D/g, '').slice(0, 2);
  return `${integer === '' ? '0' : integer},${decimals}`;
}

/** Ao sair do campo: sempre com dois decimais (`25` → `25,00`; `25,5` → `25,50`). Vazio continua vazio. */
export function completeMoneyInput(masked: string): string {
  if (masked === '') return '';
  const cents = moneyToCents(masked);
  return cents === null ? masked : formatBRL(cents).replace(/^R\$\s?/, '');
}

/** Texto do campo → centavos inteiros (`1.234,56` → `123456`). `null` quando não dá para entender. */
export function moneyToCents(masked: string): number | null {
  const text = masked.trim();
  if (!/^\d{1,3}(\.?\d{3})*(,\d{0,2})?$|^\d+(,\d{0,2})?$/.test(text)) return null;
  const [integer = '', decimals = ''] = text.replace(/\./g, '').split(',');
  const cents = Number(integer) * 100 + Number(decimals.padEnd(2, '0') || '0');
  return Number.isSafeInteger(cents) ? cents : null;
}
