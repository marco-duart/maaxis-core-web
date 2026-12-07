import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { css } from 'styled-system/css';

interface FieldProps {
  label: string;
  error?: string | undefined;
  hint?: ReactNode;
  required?: boolean;
  /** Um único controle (Input, Select…): o Field liga o rótulo, a dica e o erro a ele (`id`, `aria-describedby`, `aria-invalid`). */
  children: ReactElement<{ id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }>;
}

export function Field({ label, error, hint, required, children }: FieldProps) {
  const uid = useId();
  const controlId = children.props.id ?? `${uid}-control`;
  const noteId = `${uid}-note`;
  const control = isValidElement(children)
    ? cloneElement(children, { id: controlId, 'aria-describedby': error || hint ? noteId : undefined, 'aria-invalid': error ? true : undefined })
    : children;
  return (
    <div className={css({ display: 'flex', flexDirection: 'column', gap: '2', minW: 0 })}>
      <label htmlFor={controlId} className={css({ textStyle: 'label' })}>
        {label}
        {required && (
          <span aria-hidden="true" className={css({ color: 'danger', ml: '1' })}>
            *
          </span>
        )}
      </label>
      {control}
      {error ? (
        <span id={noteId} role="alert" className={css({ textStyle: 'bodySm', color: 'danger' })}>
          {error}
        </span>
      ) : hint ? (
        <span id={noteId} className={css({ textStyle: 'bodySm', color: 'text.muted' })}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
