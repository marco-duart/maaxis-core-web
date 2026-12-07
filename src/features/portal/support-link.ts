import { env } from '@/config/env';
import { suporteAxisMessage } from '@/content/suporte-axis';

/** Abre o WhatsApp do Suporte Axis com a mensagem pronta ([DONO]: número no .env, texto em src/content). */
export const supportWhatsappUrl = (orgName: string): string => `https://wa.me/${env.supportWhatsapp}?text=${encodeURIComponent(suporteAxisMessage(orgName))}`;
