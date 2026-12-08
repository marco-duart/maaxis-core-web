import { env } from '@/config/env';
import { suporteAxisMessage, suporteAxisPaymentsMessage } from '@/content/suporte-axis';

/** Abre o WhatsApp do Suporte Axis com a mensagem pronta ([DONO]: número no .env, texto em src/content). */
export const supportWhatsappUrl = (orgName: string): string => `https://wa.me/${env.supportWhatsapp}?text=${encodeURIComponent(suporteAxisMessage(orgName))}`;

/** WhatsApp do Suporte Axis com o pedido de ajuda para conectar o Mercado Pago. */
export const supportPaymentsWhatsappUrl = (orgName: string): string => `https://wa.me/${env.supportWhatsapp}?text=${encodeURIComponent(suporteAxisPaymentsMessage(orgName))}`;
