import { APPS } from '@/config/app-list';
import { phoneDigits } from '@/lib/phone';
import type { OrgApp } from './invite-schema';

/** "Dita: atendente", "MostraAi: garçom"… a partir do `appRoles` do Core. Só entra app que o portal sabe nomear. */
export function accessChips(appRoles: Record<string, string>): string[] {
  return APPS.flatMap((app) => {
    const role = appRoles[app.key];
    if (!role || !app.access) return [];
    return [`${app.name}: ${role === app.access.role ? app.access.label : role}`];
  });
}

/** Marcou os apps → `{ dita: 'staff' }`, o valor que o Core espera para cada um. */
export function buildAppRoles(selected: readonly OrgApp[]): Record<string, string> {
  const roles: Record<string, string> = {};
  for (const app of APPS) if (app.access && (selected as readonly string[]).includes(app.key)) roles[app.key] = app.access.role;
  return roles;
}

/** Os apps que a pessoa tem hoje, para marcar as caixinhas ao editar o acesso. */
export function selectedApps(appRoles: Record<string, string>): OrgApp[] {
  return APPS.flatMap((app) => (app.access && appRoles[app.key] ? [app.key as OrgApp] : []));
}

/** Link do WhatsApp com o convite pronto. `phone` com DDD (sem o 55); o `wa.me` pede o número com o código do país. */
export function inviteWhatsappUrl(phone: string, orgName: string, inviteUrl: string): string {
  const digits = phoneDigits(phone);
  const number = digits.length >= 10 && digits.length <= 11 ? `55${digits}` : digits;
  const text = `Olá! Você foi convidado para a empresa ${orgName} na Maaxis. Para aceitar, entre por este link: ${inviteUrl}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
