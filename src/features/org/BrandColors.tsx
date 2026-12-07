import { css } from 'styled-system/css';
import { Field } from '@/design-system/Field';
import { readableTextOn } from '@/features/interaction/brand-color';

interface BrandColorsProps {
  primary: string;
  secondary: string;
  disabled?: boolean;
  onChange: (next: { primary: string; secondary: string }) => void;
}

const colorInput = css({ w: '100%', h: '48px', p: '1', borderRadius: 'md', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border.strong', bg: 'surface', cursor: 'pointer', _disabled: { cursor: 'not-allowed', opacity: 0.6 } });

/** Cores da marca com prévia de como o cardápio fica no MostraAi. */
export function BrandColors({ primary, secondary, disabled, onChange }: BrandColorsProps) {
  return (
    <div className={css({ display: 'grid', gap: '4', gridTemplateColumns: { base: '1fr', sm: '1fr 1fr' } })}>
      <Field label="Cor principal">
        <input type="color" value={primary} disabled={disabled} onChange={(e) => onChange({ primary: e.target.value.toUpperCase(), secondary })} className={colorInput} />
      </Field>
      <Field label="Cor de apoio">
        <input type="color" value={secondary} disabled={disabled} onChange={(e) => onChange({ primary, secondary: e.target.value.toUpperCase() })} className={colorInput} />
      </Field>
      <div className={css({ gridColumn: { sm: 'span 2' }, display: 'flex', flexDirection: 'column', gap: '2' })}>
        <p className={css({ textStyle: 'label' })}>Assim fica o seu cardápio no MostraAi</p>
        <div aria-hidden="true" className={css({ borderRadius: 'lg', overflow: 'hidden', borderWidth: '1px', borderStyle: 'solid', borderColor: 'border' })}>
          <div className={css({ px: '4', py: '3', fontWeight: '700' })} style={{ background: primary, color: readableTextOn(primary) }}>
            Seu cardápio
          </div>
          <div className={css({ p: '4', display: 'flex', gap: '3', alignItems: 'center', justifyContent: 'space-between', bg: 'surface' })}>
            <span className={css({ textStyle: 'bodySm', color: 'text.muted' })}>Pastel de queijo · R$ 8,00</span>
            <span className={css({ px: '3', py: '1.5', borderRadius: 'md', fontWeight: '600', fontSize: '14px' })} style={{ background: secondary, color: readableTextOn(secondary) }}>
              Pedir
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
