import { describe, expect, it, vi } from 'vitest';
import { formatCep, lookupCep } from './cep';
import { squareCrop } from './image-crop';

const reply = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as unknown as Response);

describe('CEP', () => {
  it('aplica a máscara', () => {
    expect(formatCep('74000')).toBe('74000');
    expect(formatCep('74000000')).toBe('74000-000');
  });

  it('preenche o endereço com a resposta do ViaCEP', async () => {
    const fetcher = reply({ logradouro: 'Rua 1', bairro: 'Centro', localidade: 'Goiânia', uf: 'go' });
    expect(await lookupCep('74000-000', fetcher)).toEqual({ street: 'Rua 1', district: 'Centro', city: 'Goiânia', state: 'GO' });
    expect(fetcher).toHaveBeenCalledWith('https://viacep.com.br/ws/74000000/json/');
  });

  it('CEP que não existe, resposta ruim ou bloqueio do navegador: devolve nulo, sem estourar', async () => {
    expect(await lookupCep('74000-000', reply({ erro: true }))).toBeNull();
    expect(await lookupCep('74000-000', reply({}, false))).toBeNull();
    expect(await lookupCep('74000-000', vi.fn(async () => Promise.reject(new TypeError('blocked'))))).toBeNull();
    expect(await lookupCep('123', reply({}))).toBeNull();
  });
});

describe('recorte quadrado', () => {
  it('centraliza em fotos deitadas e em pé', () => {
    expect(squareCrop(1600, 900)).toEqual({ x: 350, y: 0, size: 900 });
    expect(squareCrop(600, 1000)).toEqual({ x: 0, y: 200, size: 600 });
    expect(squareCrop(500, 500)).toEqual({ x: 0, y: 0, size: 500 });
  });
});
