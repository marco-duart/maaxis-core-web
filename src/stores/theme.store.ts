import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';
type ResolvedTheme = 'dark' | 'light';

const KEY = 'conta:theme';
const CYCLE: ThemePreference[] = ['dark', 'light', 'system'];
const media = window.matchMedia('(prefers-color-scheme: dark)');

const resolve = (p: ThemePreference): ResolvedTheme => (p === 'system' ? (media.matches ? 'dark' : 'light') : p);
const apply = (t: ResolvedTheme): void => document.documentElement.setAttribute('data-theme', t);

// Escuro por padrão (identidade do site ma-hub); a pessoa pode trocar para claro ou "como o aparelho".
function stored(): ThemePreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'system' || v === 'light' || v === 'dark' ? v : 'dark';
  } catch {
    return 'dark';
  }
}

const initial = stored();
apply(resolve(initial));

interface ThemeState {
  preference: ThemePreference;
  theme: ResolvedTheme;
  cycle: () => void;
  setPreference: (p: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: initial,
  theme: resolve(initial),
  cycle: () => get().setPreference(CYCLE[(CYCLE.indexOf(get().preference) + 1) % CYCLE.length] ?? 'dark'),
  setPreference: (preference) => {
    try {
      localStorage.setItem(KEY, preference);
    } catch {
      /* armazenamento indisponível: vale só nesta visita */
    }
    const theme = resolve(preference);
    apply(theme);
    set({ preference, theme });
  },
}));

media.addEventListener('change', () => {
  const { preference, setPreference } = useThemeStore.getState();
  if (preference === 'system') setPreference('system');
});
