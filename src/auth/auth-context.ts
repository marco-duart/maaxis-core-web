import { createContext, useContext } from 'react';
import type { AuthService } from './maaxis';

export type AuthStatus = 'loading' | 'in' | 'out';

export interface AuthContextValue {
  status: AuthStatus;
  service: AuthService;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro do AuthProvider.');
  return value;
}
