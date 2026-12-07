import { describe, expect, it } from 'vitest';
import { documentIssue, documentTypeOf, formatDocument, isValidCnpj, isValidCpf } from './document';

describe('CPF e CNPJ', () => {
  it('aceita documentos válidos, com ou sem pontuação', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11222333000181')).toBe(true);
  });

  it('recusa dígito verificador errado, tamanho errado e sequências repetidas', () => {
    expect(isValidCpf('529.982.247-26')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('1234567890')).toBe(false);
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
    expect(isValidCnpj('00.000.000/0000-00')).toBe(false);
  });

  it('descobre o tipo pela quantidade de dígitos', () => {
    expect(documentTypeOf('529.982.247-25')).toBe('CPF');
    expect(documentTypeOf('11222333000181')).toBe('CNPJ');
    expect(documentTypeOf('123')).toBeNull();
  });

  it('aplica a máscara enquanto digita', () => {
    expect(formatDocument('52998')).toBe('529.98');
    expect(formatDocument('52998224725')).toBe('529.982.247-25');
    expect(formatDocument('112223330001')).toBe('11.222.333/0001');
    expect(formatDocument('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatDocument('11222333000181999')).toBe('11.222.333/0001-81');
  });

  it('a mensagem do campo: vazio é permitido, inválido explica', () => {
    expect(documentIssue('')).toBeNull();
    expect(documentIssue('529.982.247-25')).toBeNull();
    expect(documentIssue('529.982.247-26')).toBe('CPF inválido.');
    expect(documentIssue('11.222.333/0001-82')).toBe('CNPJ inválido.');
    expect(documentIssue('12345')).toBe('Digite os 11 números do CPF ou os 14 do CNPJ.');
  });
});
