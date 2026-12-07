import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { Field } from './Field';
import { Dialog } from './Dialog';
import { Input } from './Input';

describe('Field', () => {
  it('liga o rótulo ao campo e mostra o erro como alerta', () => {
    render(
      <Field label="E-mail" error="Confira o e-mail." required>
        <Input type="email" />
      </Field>,
    );
    const input = screen.getByLabelText(/E-mail/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Confira o e-mail.');
    expect(input).toHaveAccessibleDescription('Confira o e-mail.');
  });

  it('mostra a dica quando não há erro', () => {
    render(
      <Field label="WhatsApp" hint="Para a equipe Maaxis falar com você">
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText('WhatsApp')).toHaveAccessibleDescription('Para a equipe Maaxis falar com você');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Button', () => {
  it('em carregamento fica desabilitado e não dispara o clique', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Entrar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Entrar' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('ConfirmDialog', () => {
  it('abre como diálogo nomeado, confirma e cancela', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog open title="Sair deste aparelho?" confirmLabel="Sair" onConfirm={onConfirm} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Sair deste aparelho?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('fechado não renderiza nada', () => {
    render(<ConfirmDialog open={false} title="x" onConfirm={() => {}} onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Dialog', () => {
  it('a renderização do pai não tira o foco de quem está digitando', async () => {
    function Parent() {
      const [text, setText] = useState('');
      // `onClose` nova a cada renderização, como nos formulários do portal
      return (
        <Dialog open onClose={() => setText('')} title="Convidar">
          <label>
            Nome
            <input value={text} onChange={(e) => setText(e.target.value)} />
          </label>
        </Dialog>
      );
    }
    render(<Parent />);
    await userEvent.type(screen.getByLabelText('Nome'), 'Maria Silva');
    expect(screen.getByLabelText('Nome')).toHaveValue('Maria Silva');
    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });
});
