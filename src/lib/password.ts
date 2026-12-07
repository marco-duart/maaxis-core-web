export interface PasswordStrength {
  /** 0 = muito curta, 1 = fraca, 2 = boa, 3 = forte. */
  score: 0 | 1 | 2 | 3;
  label: string;
}

/**
 * Medidor simples e só orientativo (a regra de verdade é do Core: 8 a 72 caracteres, fora da lista de senhas comuns).
 * Conta o tamanho e quantos tipos de caractere a pessoa misturou.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length === 0) return { score: 0, label: '' };
  if (password.length < 8) return { score: 0, label: 'Muito curta' };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (password.length >= 12 && kinds >= 3) return { score: 3, label: 'Senha forte' };
  if (password.length >= 10 && kinds >= 2) return { score: 2, label: 'Senha boa' };
  return { score: 1, label: 'Senha fraca' };
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
