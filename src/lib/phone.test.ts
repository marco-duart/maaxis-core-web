import { describe, expect, it } from 'vitest';
import { formatPhone, isValidPhone, nextPhoneValue, phoneDigits } from './phone';

describe('formatPhone', () => {
  it.each([
    ['', ''],
    ['6', '(6'],
    ['62', '(62'],
    ['629', '(62) 9'],
    ['62999', '(62) 999'],
    ['629999', '(62) 9999'],
    ['6299999', '(62) 9999-9'],
    ['6233334444', '(62) 3333-4444'], // fixo: 10 dígitos
    ['62999991234', '(62) 99999-1234'], // celular: 11 dígitos
    ['629999912345678', '(62) 99999-1234'], // passou: corta
  ])('%s → %s', (input, expected) => expect(formatPhone(input)).toBe(expected));

  it('aceita o que a pessoa colou, com máscara, espaços e o 55 do país', () => {
    expect(formatPhone('(62) 99999-1234')).toBe('(62) 99999-1234');
    expect(formatPhone('+55 62 99999-1234')).toBe('(62) 99999-1234');
    expect(formatPhone('5562999991234')).toBe('(62) 99999-1234');
  });

  it('não confunde um DDD 55 com o código do país', () => {
    expect(formatPhone('55999991234')).toBe('(55) 99999-1234'); // 11 dígitos: DDD 55 (RS)
  });
});

describe('phoneDigits', () => {
  it('só dígitos, no máximo 11, sem o 55 quando há DDD depois', () => {
    expect(phoneDigits('(62) 99999-1234')).toBe('62999991234');
    expect(phoneDigits('+55 (62) 99999-1234')).toBe('62999991234');
    expect(phoneDigits('abc')).toBe('');
  });
});

describe('nextPhoneValue (apagar)', () => {
  it('apagar só a pontuação leva o último dígito junto, para não travar', () => {
    // "(62) 9999-9" → pessoa apaga o "-": "(62) 99999" não mudaria nada; sai o último dígito
    expect(nextPhoneValue('(62) 99999', '(62) 9999-9')).toBe('(62) 9999');
  });

  it('apagar um dígito comum só tira esse dígito', () => {
    expect(nextPhoneValue('(62) 9999-', '(62) 9999-9')).toBe('(62) 9999');
    expect(nextPhoneValue('(62) 9999-1', '(62) 9999-12')).toBe('(62) 9999-1');
  });

  it('digitar acrescenta e formata', () => {
    expect(nextPhoneValue('(62) 99991', '(62) 9999')).toBe('(62) 9999-1');
  });
});

describe('isValidPhone', () => {
  it('vazio vale; com DDD e 8 ou 9 dígitos vale; o resto não', () => {
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone('(62) 3333-4444')).toBe(true);
    expect(isValidPhone('(62) 99999-1234')).toBe(true);
    expect(isValidPhone('(62) 9999')).toBe(false);
    expect(isValidPhone('99999-1234')).toBe(false); // sem DDD: 9 dígitos
  });
});
