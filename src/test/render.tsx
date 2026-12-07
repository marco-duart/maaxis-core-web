import { StrictMode, type ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '@/auth/AuthProvider';
import { fakeAuth, type FakeAuth } from './auth';

/** Renderiza com roteador em memória, TanStack Query sem tentativas repetidas e o login de mentira (por padrão, já entrou). */
export function renderWithProviders(ui: ReactElement, { route = '/', auth = fakeAuth(), strict = false }: { route?: string; auth?: FakeAuth; strict?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const tree = (
    <QueryClientProvider client={client}>
      <AuthProvider service={auth}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
  // `strict`: o modo estrito do React roda os efeitos duas vezes, como no desenvolvimento. Serve para provar que nada dispara em dobro.
  const result = render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  return { ...result, auth, client };
}
