import { MessageCircle } from 'lucide-react';
import { css } from 'styled-system/css';
import { Card } from '@/design-system/Card';
import { suporteAxis } from '@/content/suporte-axis';
import { supportWhatsappUrl } from './support-link';

/** Cartão padrão para qualquer `PLAN_LIMIT` do portal: explica o limite e leva ao WhatsApp do Suporte Axis. */
export function PlanLimitCard({ orgName, message = 'Isto passa do limite do plano gratuito.', announce = true }: { orgName: string; message?: string; /** `false` quando o cartão é só uma explicação fixa da tela (não um erro que acabou de acontecer). */ announce?: boolean }) {
  return (
    <Card className={css({ display: 'flex', flexDirection: 'column', gap: '3', borderColor: 'warning' })}>
      <p {...(announce ? { role: 'alert' } : {})} className={css({ textStyle: 'label' })}>
        {message}
      </p>
      <p className={css({ textStyle: 'body', color: 'text.muted' })}>{suporteAxis.paragraphs[0]}</p>
      <a
        href={supportWhatsappUrl(orgName)}
        target="_blank"
        rel="noopener noreferrer"
        className={css({ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '2', minH: '48px', px: '5', borderRadius: 'md', bg: 'brand', color: 'text.onBrand', fontWeight: '600', _hover: { bg: 'brand.hover' } })}
      >
        <MessageCircle size={18} aria-hidden="true" />
        {suporteAxis.cta}
      </a>
    </Card>
  );
}
