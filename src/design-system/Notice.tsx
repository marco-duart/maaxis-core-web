import type { ReactNode } from 'react';
import { css } from 'styled-system/css';

type Tone = 'danger' | 'info' | 'success';

const ROLE: Record<Tone, 'alert' | 'status'> = { danger: 'alert', info: 'status', success: 'status' };

// Mapa fixo (e não template string): o Panda só gera o CSS de estilos que consegue ler no código.
const STYLE: Record<Tone, string> = {
  danger: css({ bg: 'danger.soft', borderColor: 'danger' }),
  info: css({ bg: 'info.soft', borderColor: 'info' }),
  success: css({ bg: 'success.soft', borderColor: 'success' }),
};

const base = css({ p: '4', borderRadius: 'md', textStyle: 'body', borderWidth: '1px', borderStyle: 'solid' });

/** Aviso em bloco (erro do formulário, "e-mail confirmado"…). Erro usa role=alert; os demais, status. */
export function Notice({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div role={ROLE[tone]} className={`${base} ${STYLE[tone]}`}>
      {children}
    </div>
  );
}
