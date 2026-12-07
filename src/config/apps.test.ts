import { describe, expect, it } from 'vitest';
import { buildApps } from './apps';

describe('links dos aplicativos', () => {
  it('sem VITE_APP_LINKS usa os endereços do ma-hub', () => {
    const apps = buildApps('');
    expect(apps.map((a) => a.key)).toEqual(['dita', 'mostra-ai', 'profyla', 'rasttro']);
    expect(apps[0]?.webUrl).toBe('https://www.dita.app.br');
    expect(apps[0]?.playUrl).toContain('play.google.com');
  });

  it('o JSON do ambiente troca só o que foi informado', () => {
    const apps = buildApps('{"dita":{"web":"https://app.dita.test"}}');
    expect(apps[0]?.webUrl).toBe('https://app.dita.test');
    expect(apps[0]?.playUrl).toContain('com.dita_mobile.app');
    expect(apps[1]?.webUrl).toBe('https://mostraai.app.br');
  });

  it('JSON quebrado ou com endereço inválido falha com mensagem clara', () => {
    expect(() => buildApps('{oi')).toThrow(/VITE_APP_LINKS não é um JSON/);
    expect(() => buildApps('{"dita":{"web":"sem-url"}}')).toThrow(/VITE_APP_LINKS/);
  });

  it('cada app com papel na equipe tem o valor que o Core espera', () => {
    const roles = Object.fromEntries(buildApps('').filter((a) => a.access).map((a) => [a.key, a.access?.role]));
    expect(roles).toEqual({ dita: 'staff', 'mostra-ai': 'partner', profyla: 'recruiter' });
  });
});
