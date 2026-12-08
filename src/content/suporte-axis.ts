/**
 * [DONO] Texto do bloco "O que é o Suporte Axis" (tela Plano e cartão de limite). PROVISÓRIO: o dono troca por aqui, sem
 * mexer em tela nenhuma. O número do WhatsApp vem do .env (VITE_SUPPORT_WHATSAPP).
 */
export const suporteAxis = {
  title: 'O que é o Suporte Axis',
  paragraphs: [
    'É o plano com a equipe da M.A. Axis do seu lado: mais pessoas na equipe, mais produtos e mensagens, e a gente entra na sua conta para ajudar quando você pedir.',
    'Você fala com a equipe pelo WhatsApp e combina o melhor plano para o seu negócio.',
  ],
  cta: 'Quero o Suporte Axis',
} as const;

/** Mensagem que já vai escrita no WhatsApp do suporte. */
export const suporteAxisMessage = (orgName: string): string => `Olá! Quero contratar o Suporte Axis para a empresa ${orgName}.`;

/** Pedido de ajuda para conectar o Mercado Pago (tela Recebimentos). */
export const suporteAxisPaymentsMessage = (orgName: string): string => `Olá! Preciso de ajuda para conectar o Mercado Pago da empresa ${orgName} e receber pelo portal.`;
