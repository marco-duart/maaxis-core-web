import { vi, type Mock } from 'vitest';
import type { AuthService } from '@/auth/maaxis';

export type FakeAuth = { [K in keyof AuthService]: Mock<AuthService[K]> } & { signedIn: boolean };

/**
 * Login de mentira para os testes: sem `window.location` nem rede. `clearLocalSession` esquece a sessão e avisa quem ouve
 * (como o `oidc-client-ts` faz). `signedIn: false` simula quem ainda não entrou.
 */
export function fakeAuth(options: { signedIn?: boolean } = {}): FakeAuth {
  const listeners = new Set<(signedIn: boolean) => void>();
  const auth: FakeAuth = {
    signedIn: options.signedIn ?? true,
    hasSession: vi.fn(async () => auth.signedIn),
    login: vi.fn(async () => undefined),
    signup: vi.fn(async () => undefined),
    completeLogin: vi.fn(async () => '/'),
    logout: vi.fn(async () => undefined),
    accessToken: vi.fn(async () => (auth.signedIn ? 'token-1' : null)),
    renewAccessToken: vi.fn(async () => null),
    clearLocalSession: vi.fn(async () => {
      auth.signedIn = false;
      listeners.forEach((l) => l(false));
    }),
    onChange: vi.fn((listener: (signedIn: boolean) => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    }),
  };
  return auth;
}
