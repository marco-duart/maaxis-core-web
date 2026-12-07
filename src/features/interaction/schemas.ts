import { z } from 'zod';
import { isValidPhone } from '@/lib/phone';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/password';

const email = z.string().trim().min(1, 'Informe o e-mail.').max(254, 'E-mail muito longo.').pipe(z.email('Confira o e-mail.'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe a senha.'),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Informe o seu nome.').max(120, 'Nome muito longo.'),
  email,
  phone: z.string().refine(isValidPhone, 'Confira o WhatsApp (com DDD).'),
  password: z.string().min(PASSWORD_MIN, `Use pelo menos ${PASSWORD_MIN} caracteres.`).max(PASSWORD_MAX, `Use no máximo ${PASSWORD_MAX} caracteres.`),
  acceptTerms: z.boolean().refine((v) => v, 'Marque para continuar.'),
});
export type SignupValues = z.infer<typeof signupSchema>;
