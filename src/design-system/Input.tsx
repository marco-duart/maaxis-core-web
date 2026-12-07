import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { css } from 'styled-system/css';
import { input } from 'styled-system/recipes';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...rest }, ref) => (
  <input ref={ref} className={input() + (className ? ` ${className}` : '')} {...rest} />
));
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...rest }, ref) => (
  <textarea ref={ref} rows={3} className={input() + ' ' + css({ h: 'auto', py: '3', resize: 'vertical', lineHeight: '1.5' }) + (className ? ` ${className}` : '')} {...rest} />
));
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...rest }, ref) => (
  <select ref={ref} className={input() + ' ' + css({ pr: '8', cursor: 'pointer' }) + (className ? ` ${className}` : '')} {...rest}>
    {children}
  </select>
));
Select.displayName = 'Select';
