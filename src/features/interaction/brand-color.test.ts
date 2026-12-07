import { describe, expect, it } from 'vitest';
import { brandStyle, contrastRatio, mix, readableTextOn, safeBrandColor } from './brand-color';

describe('safeBrandColor', () => {
  it('aceita #RRGGBB (em qualquer caixa) e usa o destaque Maaxis nos demais casos', () => {
    expect(safeBrandColor('#25d366')).toBe('#25D366');
    for (const bad of ['', 'red', '#fff', '#GGGGGG', 'javascript:alert(1)', 'url(x)', null, undefined]) expect(safeBrandColor(bad), String(bad)).toBe('#8F94FF');
  });
});

describe('contraste do texto sobre a cor do app', () => {
  // cores reais do clients.dev.json do Core e extremos: o texto sobre o botão sempre passa de 4,5:1 (AA)
  it.each(['#25D366', '#8F94FF', '#FFA94D', '#C084F5', '#3EE0C4', '#FFFFFF', '#000000', '#FFEB3B', '#1A237E', '#808080', '#767676'])('%s', (color) => {
    expect(contrastRatio(color, readableTextOn(color))).toBeGreaterThanOrEqual(4.5);
  });

  it('escolhe texto escuro em fundo claro e branco em fundo escuro', () => {
    expect(readableTextOn('#FFEB3B')).toBe('#060814');
    expect(readableTextOn('#1A237E')).toBe('#FFFFFF');
  });
});

describe('brandStyle', () => {
  it('troca só as variáveis de destaque, com o hover mais perto do texto', () => {
    const style = brandStyle('#25D366');
    expect(style['--colors-brand']).toBe('#25D366');
    expect(style['--colors-text.on-brand']).toBe('#060814');
    expect(style['--colors-brand.hover']).toBe(mix('#25D366', '#FFFFFF', 0.18));
    expect(contrastRatio(style['--colors-brand.hover'], style['--colors-text.on-brand'])).toBeGreaterThanOrEqual(4.5);
  });

  it('cor inválida não quebra: cai no destaque padrão', () => {
    expect(brandStyle('lixo')['--colors-brand']).toBe('#8F94FF');
  });
});
