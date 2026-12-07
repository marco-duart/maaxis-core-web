import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const base = { VITE_SUPPORT_WHATSAPP: '5562994069668' };

describe('parseEnv', () => {
  it('usa a mesma origem como emissor quando VITE_MAAXIS_ISSUER está vazio', () => {
    const env = parseEnv({ ...base, VITE_MAAXIS_ISSUER: '' }, 'https://conta.ma-axis.com.br');
    expect(env.issuer).toBe('https://conta.ma-axis.com.br/oidc');
    expect(env.clientId).toBe('maaxis-conta');
    expect(env.apiUrl).toBe('');
  });

  it('respeita o emissor e a API informados, sem barra no fim', () => {
    const env = parseEnv({ ...base, VITE_MAAXIS_ISSUER: 'http://localhost:3030/oidc', VITE_CORE_API_URL: 'http://localhost:3030/' }, 'http://localhost:5180');
    expect(env.issuer).toBe('http://localhost:3030/oidc');
    expect(env.apiUrl).toBe('http://localhost:3030');
  });

  it('recusa o WhatsApp do suporte ausente ou com letras e explica o que está errado', () => {
    expect(() => parseEnv({}, 'http://x')).toThrow(/VITE_SUPPORT_WHATSAPP/);
    expect(() => parseEnv({ VITE_SUPPORT_WHATSAPP: '(62) 99406-9668' }, 'http://x')).toThrow(/Só dígitos/);
  });
});
