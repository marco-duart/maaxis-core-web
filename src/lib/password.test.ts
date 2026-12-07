import { describe, expect, it } from 'vitest';
import { passwordStrength } from './password';

describe('passwordStrength', () => {
  it.each([
    ['', 0, ''],
    ['abc', 0, 'Muito curta'],
    ['abcdefg', 0, 'Muito curta'],
    ['abcdefgh', 1, 'Senha fraca'],
    ['abcdefgh1', 1, 'Senha fraca'],
    ['abcdefgh12', 2, 'Senha boa'],
    ['abcdefghijkl', 1, 'Senha fraca'], // longa mas só letras minúsculas
    ['Abcdefghij12', 3, 'Senha forte'],
    ['correta cavalo bateria grampo', 2, 'Senha boa'], // frase longa: o espaço conta como outro tipo de caractere
  ])('%j → nota %i (%s)', (password, score, label) => expect(passwordStrength(password)).toEqual({ score, label }));
});
