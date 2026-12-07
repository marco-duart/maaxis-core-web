import type { CSSProperties } from 'react';

const FALLBACK = '#8F94FF';

const HEX = /^#[0-9a-f]{6}$/i;

/** Cor do app no formato `#RRGGBB`; qualquer outra coisa cai no destaque padrão da Maaxis. */
export function safeBrandColor(value: string | null | undefined): string {
  return value && HEX.test(value) ? value.toUpperCase() : FALLBACK;
}

function channels(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Luminância relativa (WCAG 2.x). */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste (1 a 21) entre duas cores `#RRGGBB`. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const DARK_TEXT = '#060814';
const LIGHT_TEXT = '#FFFFFF';

/** Texto legível sobre a cor do app: o de maior contraste entre escuro e branco. */
export function readableTextOn(background: string): string {
  return contrastRatio(background, DARK_TEXT) >= contrastRatio(background, LIGHT_TEXT) ? DARK_TEXT : LIGHT_TEXT;
}

/** Mistura `hex` com `toward` (0 = só `hex`, 1 = só `toward`). */
export function mix(hex: string, toward: string, amount: number): string {
  const [r1, g1, b1] = channels(hex);
  const [r2, g2, b2] = channels(toward);
  const part = (from: number, to: number) => Math.round(from + (to - from) * amount).toString(16).padStart(2, '0');
  return `#${part(r1, r2)}${part(g1, g2)}${part(b1, b2)}`.toUpperCase();
}

export type BrandStyle = CSSProperties & {
  '--colors-brand': string;
  '--colors-brand.hover': string;
  '--colors-text.on-brand': string;
};

/**
 * Variáveis CSS que trocam o destaque da tela de login pela cor do app que pediu a entrada. Valem só dentro do elemento
 * que recebe o estilo. O texto sobre o destaque sempre tem contraste AA (≥ 4,5), seja qual for a cor do app.
 * Os nomes das variáveis são os do Panda (o ponto do nome do token é mantido: `--colors-text.on-brand`). `brand.text` (texto
 * colorido sobre o fundo da página) fica de fora de propósito: a cor do app pode não ter contraste com o fundo claro.
 */
export function brandStyle(brandColor: string | null | undefined): BrandStyle {
  const color = safeBrandColor(brandColor);
  const onBrand = readableTextOn(color);
  // o "passar o mouse" clareia para texto escuro e escurece para texto branco: o contraste com o texto só melhora
  const hover = onBrand === DARK_TEXT ? mix(color, '#FFFFFF', 0.18) : mix(color, '#000000', 0.18);
  return { '--colors-brand': color, '--colors-brand.hover': hover, '--colors-text.on-brand': onBrand };
}
