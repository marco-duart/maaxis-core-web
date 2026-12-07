import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/api/errors';
import { friendlyMessage, type MessageOverrides } from '@/api/messages';

/**
 * Devolve o erro do Core para o formulário: `VALIDATION_ERROR` vira mensagem embaixo de cada campo (`errors[].path`);
 * o resto vira uma mensagem única no topo. Retorna o texto do topo (ou `null` se tudo caiu em campos).
 */
export function applyServerError<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: readonly FieldPath<T>[], overrides: MessageOverrides = {}): string | null {
  if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
    const byPath = error.fieldErrors();
    let placed = 0;
    for (const field of fields) {
      const message = byPath[field];
      if (message) {
        setError(field, { type: 'server', message });
        placed += 1;
      }
    }
    return placed > 0 ? null : friendlyMessage(error, overrides);
  }
  return friendlyMessage(error, overrides);
}
