import type { components } from '@/api/schema';

type PlatformRole = components['schemas']['User']['platformRole'];

/** Só `MAAXIS_SUPPORT` e `MAAXIS_ADMIN` abrem sessão de suporte. */
export const isPlatformStaff = (role: PlatformRole): boolean => role === 'MAAXIS_SUPPORT' || role === 'MAAXIS_ADMIN';
