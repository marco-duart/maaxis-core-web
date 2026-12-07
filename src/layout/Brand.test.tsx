import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Brand } from './Brand';

describe('Brand', () => {
  it('mostra o nome e usa o ícone oficial como imagem decorativa', () => {
    const { container } = render(<Brand />);
    expect(screen.getByText('Maaxis')).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/maaxis-core-icon.svg');
    expect(img).toHaveAttribute('alt', ''); // decorativo: leitor de tela não repete "Maaxis"
  });
});
