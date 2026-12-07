import { Monitor, Moon, Sun } from 'lucide-react';
import { css } from 'styled-system/css';
import { useThemeStore, type ThemePreference } from '@/stores/theme.store';

const LABEL: Record<ThemePreference, string> = { dark: 'escuro', light: 'claro', system: 'igual ao aparelho' };
const ICON = { dark: Moon, light: Sun, system: Monitor } as const;

export function ThemeToggle() {
  const preference = useThemeStore((s) => s.preference);
  const cycle = useThemeStore((s) => s.cycle);
  const Icon = ICON[preference];
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Aparência: ${LABEL[preference]}. Toque para trocar.`}
      title={`Aparência: ${LABEL[preference]}`}
      className={css({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minW: '44px', minH: '44px', borderRadius: 'md', color: 'text.muted', cursor: 'pointer', _hover: { color: 'text', bg: 'surface.elevated' } })}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
