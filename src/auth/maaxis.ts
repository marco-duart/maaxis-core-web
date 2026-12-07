import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';
import { env } from '@/config/env';

/**
 * O portal é o cliente OIDC `maaxis-conta` (CONTRATO-INTEGRACAO §2.3). Tudo que os componentes precisam passa por esta
 * interface, para os testes trocarem o login de verdade por um falso sem mexer em `window.location`.
 */
export interface AuthService {
  /** Há sessão utilizável? Tenta renovar uma sessão vencida; se não der, limpa e devolve `false`. */
  hasSession(): Promise<boolean>;
  /** Vai para a tela de entrada do Core e volta em `returnTo`. */
  login(returnTo?: string): Promise<void>;
  /** Igual a `login`, mas a tela abre na aba "Criar conta". */
  signup(returnTo?: string): Promise<void>;
  /** Rota `/auth/callback`: conclui o login e devolve para onde ir depois. */
  completeLogin(): Promise<string>;
  /** Encerra a sessão local e a do Core (volta para a raiz do portal). */
  logout(): Promise<void>;
  accessToken(): Promise<string | null>;
  /** Renova o token uma vez. `null` = a sessão acabou. */
  renewAccessToken(): Promise<string | null>;
  /** Esquece a sessão só neste navegador (o Core já a encerrou, ex.: depois de trocar a senha). */
  clearLocalSession(): Promise<void>;
  /** Avisa quando entra ou sai alguém (inclusive em outra aba). Devolve o cancelamento. */
  onChange(listener: (signedIn: boolean) => void): () => void;
}

let manager: UserManager | null = null;

function userManager(): UserManager {
  manager ??= new UserManager({
    authority: env.issuer,
    client_id: env.clientId,
    redirect_uri: `${window.location.origin}/auth/callback`,
    post_logout_redirect_uri: window.location.origin,
    response_type: 'code',
    scope: 'openid profile email offline_access',
    userStore: new WebStorageStateStore({ store: window.localStorage }), // continua logado ao reabrir
    automaticSilentRenew: true, // usa o refresh token antes de expirar
    loadUserInfo: false,
  });
  return manager;
}

const returnToOf = (state: unknown): string => {
  const value = typeof state === 'object' && state !== null ? (state as { returnTo?: unknown }).returnTo : undefined;
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/';
};

export const maaxisAuth: AuthService = {
  async hasSession() {
    const m = userManager();
    const user = await m.getUser();
    if (!user) return false;
    if (!user.expired) return true;
    try {
      return (await m.signinSilent()) !== null;
    } catch {
      await m.removeUser();
      return false;
    }
  },
  async login(returnTo = `${window.location.pathname}${window.location.search}`) {
    await userManager().signinRedirect({ state: { returnTo } });
  },
  async signup(returnTo = '/') {
    await userManager().signinRedirect({ state: { returnTo }, extraQueryParams: { screen_hint: 'signup' } });
  },
  async completeLogin() {
    const user: User = await userManager().signinRedirectCallback();
    return returnToOf(user.state);
  },
  async logout() {
    await userManager().signoutRedirect();
  },
  async accessToken() {
    const m = userManager();
    const user = await m.getUser();
    if (!user) return null;
    if (user.expired) {
      try {
        return (await m.signinSilent())?.access_token ?? null;
      } catch {
        return null;
      }
    }
    return user.access_token;
  },
  async renewAccessToken() {
    try {
      return (await userManager().signinSilent())?.access_token ?? null;
    } catch {
      return null;
    }
  },
  async clearLocalSession() {
    await userManager().removeUser();
  },
  onChange(listener) {
    const { events } = userManager();
    const loaded = () => listener(true);
    const unloaded = () => listener(false);
    events.addUserLoaded(loaded);
    events.addUserUnloaded(unloaded);
    return () => {
      events.removeUserLoaded(loaded);
      events.removeUserUnloaded(unloaded);
    };
  },
};
