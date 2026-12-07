import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { css } from 'styled-system/css';
import { Input } from './Input';

/** Campo de senha com o botão "mostrar": a pessoa confere o que digitou (no celular errar a senha é comum). */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(({ className, ...rest }, ref) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className={css({ position: 'relative' })}>
      <Input ref={ref} type={visible ? 'text' : 'password'} className={css({ pr: '14' }) + (className ? ` ${className}` : '')} autoCapitalize="none" autoCorrect="off" spellCheck={false} {...rest} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Esconder a senha' : 'Mostrar a senha'}
        aria-pressed={visible}
        className={css({ position: 'absolute', top: '2px', right: '2px', w: '44px', h: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'text.muted', cursor: 'pointer', borderRadius: 'md', _hover: { color: 'text' } })}
      >
        {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';
