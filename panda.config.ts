import { defineConfig, defineRecipe } from '@pandacss/dev';

// Tema "Maaxis": mesmos tokens do site ma-hub (fundo #070914, destaque #8f94ff → #38bdf8), escuro por padrão e modo claro.
// Letras grandes e alvos de toque de 44–48 px: o público é o comerciante leigo, quase sempre no celular.

const button = defineRecipe({
  className: 'button',
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2',
    fontWeight: '600',
    fontFamily: 'body',
    borderRadius: 'md',
    cursor: 'pointer',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'transparent',
    whiteSpace: 'nowrap',
    transition: 'background-color .12s ease, border-color .12s ease, transform .05s ease',
    _disabled: { opacity: 0.55, cursor: 'not-allowed' },
    _active: { transform: 'translateY(1px)' },
  },
  variants: {
    variant: {
      primary: { bg: 'brand', color: 'text.onBrand', _hover: { bg: 'brand.hover' } },
      secondary: { bg: 'surface.elevated', color: 'text', borderColor: 'border.strong', _hover: { borderColor: 'brand' } },
      ghost: { bg: 'transparent', color: 'text', _hover: { bg: 'surface.elevated' } },
      danger: { bg: 'danger', color: 'text.onDanger', _hover: { opacity: 0.9 } },
    },
    size: {
      sm: { h: '36px', px: '3', fontSize: '14px' },
      md: { h: '44px', px: '5', fontSize: '16px' },
      lg: { h: '48px', px: '6', fontSize: '17px' },
    },
    fullWidth: { true: { width: '100%' } },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

const badge = defineRecipe({
  className: 'badge',
  base: { display: 'inline-flex', alignItems: 'center', gap: '1', borderRadius: 'full', fontSize: '13px', fontWeight: '600', px: '3', h: '26px', whiteSpace: 'nowrap' },
  variants: {
    tone: {
      neutral: { bg: 'surface.elevated', color: 'text.muted', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border' },
      brand: { bg: 'brand.soft', color: 'brand.text' },
      success: { bg: 'success.soft', color: 'success' },
      warning: { bg: 'warning.soft', color: 'warning' },
      danger: { bg: 'danger.soft', color: 'danger' },
      info: { bg: 'info.soft', color: 'info' },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

const input = defineRecipe({
  className: 'input',
  base: {
    width: '100%',
    h: '48px',
    px: '4',
    borderRadius: 'md',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'border.strong',
    bg: 'surface',
    color: 'text',
    fontSize: '16px', // 16 px evita o zoom automático do iOS ao focar o campo
    fontFamily: 'body',
    _placeholder: { color: 'text.muted' },
    _focus: { borderColor: 'brand' },
    _invalid: { borderColor: 'danger' },
    _disabled: { opacity: 0.6, cursor: 'not-allowed', bg: 'surface.elevated' },
  },
});

const card = defineRecipe({
  className: 'card',
  base: { bg: 'surface', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border', borderRadius: 'lg', boxShadow: 'card', p: '6' },
});

export default defineConfig({
  preflight: true,
  include: ['./src/**/*.{js,jsx,ts,tsx}'],
  exclude: [],
  jsxFramework: 'react',
  conditions: { light: '[data-theme=light] &', dark: '[data-theme=dark] &' },

  theme: {
    extend: {
      tokens: {
        colors: {
          axis: {
            100: { value: '#DDE0FF' },
            300: { value: '#B4B8FF' },
            400: { value: '#8F94FF' },
            500: { value: '#5A60E8' },
            600: { value: '#4249C9' },
            800: { value: '#1E2352' },
          },
          cyan: { 400: { value: '#38BDF8' } },
        },
        fonts: {
          heading: { value: '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif' },
          body: { value: '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif' },
          mono: { value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
        },
      },
      semanticTokens: {
        colors: {
          canvas: { value: { base: '#070914', _light: '#F4F5FB' } },
          surface: { value: { base: '#10152A', _light: '#FFFFFF' } },
          'surface.elevated': { value: { base: '#161C38', _light: '#EEF0FA' } },
          border: { value: { base: '#232947', _light: '#DCDFEE' } },
          // bordas de campos e botões: precisam de contraste ≥ 3:1 contra o fundo (WCAG 1.4.11)
          'border.strong': { value: { base: '#6B739A', _light: '#6E7595' } },
          text: { value: { base: '#EEF1FF', _light: '#12162B' } },
          'text.muted': { value: { base: '#A8B0CC', _light: '#4A5273' } },
          'text.onBrand': { value: { base: '#060814', _light: '#FFFFFF' } },
          'text.onDanger': { value: { base: '#1A0505', _light: '#FFFFFF' } },
          brand: { value: { base: '{colors.axis.400}', _light: '{colors.axis.600}' } },
          'brand.hover': { value: { base: '{colors.axis.300}', _light: '#3239A8' } },
          'brand.text': { value: { base: '{colors.axis.300}', _light: '{colors.axis.600}' } },
          'brand.soft': { value: { base: '{colors.axis.800}', _light: '#E4E6FF' } },
          accent: { value: '{colors.cyan.400}' },
          success: { value: { base: '#4FD08A', _light: '#186A40' } },
          warning: { value: { base: '#F0BC4A', _light: '#8A5A00' } },
          danger: { value: { base: '#FF7A72', _light: '#B3261E' } },
          info: { value: { base: '#58B8F0', _light: '#1B6A99' } },
          'success.soft': { value: { base: 'color-mix(in srgb, #4FD08A 16%, transparent)', _light: 'color-mix(in srgb, #186A40 12%, transparent)' } },
          'warning.soft': { value: { base: 'color-mix(in srgb, #F0BC4A 16%, transparent)', _light: 'color-mix(in srgb, #8A5A00 12%, transparent)' } },
          'danger.soft': { value: { base: 'color-mix(in srgb, #FF7A72 16%, transparent)', _light: 'color-mix(in srgb, #B3261E 10%, transparent)' } },
          'info.soft': { value: { base: 'color-mix(in srgb, #58B8F0 16%, transparent)', _light: 'color-mix(in srgb, #1B6A99 12%, transparent)' } },
        },
        shadows: {
          card: { value: { base: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -16px rgba(0,0,0,0.75)', _light: '0 1px 2px rgba(18,22,43,0.06), 0 12px 28px -18px rgba(18,22,43,0.3)' } },
        },
      },
      recipes: { button, badge, input, card },
      textStyles: {
        display: { value: { fontFamily: 'heading', fontSize: '32px', lineHeight: '38px', fontWeight: '700' } },
        h1: { value: { fontFamily: 'heading', fontSize: '28px', lineHeight: '34px', fontWeight: '700' } },
        h2: { value: { fontFamily: 'heading', fontSize: '22px', lineHeight: '28px', fontWeight: '650' } },
        h3: { value: { fontFamily: 'heading', fontSize: '18px', lineHeight: '24px', fontWeight: '650' } },
        body: { value: { fontFamily: 'body', fontSize: '16px', lineHeight: '24px', fontWeight: '400' } },
        bodySm: { value: { fontFamily: 'body', fontSize: '14px', lineHeight: '21px', fontWeight: '400' } },
        label: { value: { fontFamily: 'body', fontSize: '15px', lineHeight: '20px', fontWeight: '600' } },
        caption: { value: { fontFamily: 'body', fontSize: '13px', lineHeight: '18px', fontWeight: '500' } },
      },
    },
  },
  outdir: 'styled-system',
});
