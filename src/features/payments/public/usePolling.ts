import { useEffect, useRef, useState } from 'react';

interface Options {
  /** Liga e desliga a conferência. Cada vez que liga, a contagem de tempo recomeça. */
  enabled: boolean;
  /** Muda quando é "outro pagamento" (um novo Pix): zera o "parei de conferir". */
  resetKey: string;
  intervalMs?: number;
  maxMs?: number;
}

/**
 * Conferência leve: chama `tick` a cada `intervalMs` enquanto a aba estiver visível e para sozinha depois de `maxMs`
 * (padrão 5 s por até 2 min). Devolve `true` quando parou por tempo: aí só vale o botão manual.
 */
export function usePolling(tick: () => void, { enabled, resetKey, intervalMs = 5000, maxMs = 120_000 }: Options): boolean {
  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });
  const [timedOutKey, setTimedOutKey] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const startedAt = Date.now();
    const id = setInterval(() => {
      if (Date.now() - startedAt >= maxMs) {
        clearInterval(id);
        setTimedOutKey(resetKey);
        return;
      }
      if (document.visibilityState === 'visible') tickRef.current();
    }, intervalMs);
    return () => clearInterval(id);
  }, [enabled, resetKey, intervalMs, maxMs]);

  return enabled && timedOutKey === resetKey;
}

/** Hora atual que se atualiza sozinha (para "este Pix venceu"). */
export function useNow(everyMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
