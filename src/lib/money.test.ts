import { describe, expect, it } from 'vitest';
import { completeMoneyInput, formatBRL, maskMoneyInput, moneyToCents } from './money';

describe('dinheiro em reais', () => {
  it('formata centavos em reais pt-BR', () => {
    expect(formatBRL(0)).toBe('R$ 0,00');
    expect(formatBRL(5)).toBe('R$ 0,05');
    expect(formatBRL(12345)).toBe('R$ 123,45');
    expect(formatBRL(123456789)).toBe('R$ 1.234.567,89');
  });

  it('máscara: milhar com ponto, vírgula só para os centavos, no máximo 2 decimais', () => {
    expect(maskMoneyInput('')).toBe('');
    expect(maskMoneyInput('5')).toBe('5');
    expect(maskMoneyInput('1500')).toBe('1.500');
    expect(maskMoneyInput('1.500')).toBe('1.500');
    expect(maskMoneyInput('25,5')).toBe('25,5');
    expect(maskMoneyInput('25,567')).toBe('25,56');
    expect(maskMoneyInput(',5')).toBe('0,5');
    expect(maskMoneyInput('abc12x')).toBe('12');
    expect(maskMoneyInput('0012')).toBe('12');
    expect(maskMoneyInput('99999999999')).toBe('9.999.999');
  });

  it('converte o texto do campo em centavos inteiros', () => {
    expect(moneyToCents('1,00')).toBe(100);
    expect(moneyToCents('1')).toBe(100);
    expect(moneyToCents('25,5')).toBe(2550);
    expect(moneyToCents('1.234,56')).toBe(123456);
    expect(moneyToCents('100.000,00')).toBe(10_000_000);
    expect(moneyToCents('0,05')).toBe(5);
    expect(moneyToCents('0,10')).toBe(10);
    expect(moneyToCents('19,99')).toBe(1999);
    expect(moneyToCents('')).toBeNull();
    expect(moneyToCents('abc')).toBeNull();
    expect(moneyToCents('12,345')).toBeNull();
  });

  it('ao sair do campo completa os centavos', () => {
    expect(completeMoneyInput('25')).toBe('25,00');
    expect(completeMoneyInput('25,5')).toBe('25,50');
    expect(completeMoneyInput('1.500')).toBe('1.500,00');
    expect(completeMoneyInput('')).toBe('');
  });
});
