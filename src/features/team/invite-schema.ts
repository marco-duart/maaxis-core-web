import { z } from 'zod';
import { ORG_APP_KEYS, type OrgAppKey } from '@/config/apps';
import { phoneDigits } from '@/lib/phone';

export type OrgApp = OrgAppKey;

/** Convite por e-mail **ou** por WhatsApp (um dos dois). Convite só por WhatsApp não exige e-mail confirmado de quem aceita. */
export const inviteSchema = z
  .object({
    via: z.enum(['email', 'whatsapp']),
    email: z.string().trim(),
    phone: z.string(),
    role: z.enum(['ADMIN', 'MEMBER']),
    apps: z.array(z.enum(ORG_APP_KEYS)),
  })
  .superRefine((v, ctx) => {
    if (v.via === 'email' && !z.email().safeParse(v.email).success) ctx.addIssue({ code: 'custom', path: ['email'], message: 'Confira o e-mail.' });
    if (v.via === 'whatsapp' && ![10, 11].includes(phoneDigits(v.phone).length)) ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Confira o WhatsApp (com DDD).' });
  });
export type InviteValues = z.infer<typeof inviteSchema>;
