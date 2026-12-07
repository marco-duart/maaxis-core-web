import { useEffect } from 'react';

/** Título da aba: "<tela> · Minha conta Maaxis". Leitores de tela anunciam a troca de tela por ele. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Minha conta Maaxis`;
  }, [title]);
}
