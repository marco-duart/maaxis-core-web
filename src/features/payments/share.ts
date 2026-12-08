import { formatBRL } from '@/lib/money';

/** Abre o WhatsApp (sem escolher contato) com a mensagem pronta e o link de pagamento. */
export function linkWhatsappUrl(link: { url: string; description: string; amountCents: number }, orgName: string): string {
  const text = `Olá! Segue o link para pagar "${link.description}" (${formatBRL(link.amountCents)}) em ${orgName}: ${link.url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
