import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';
import { clearFlash, setFlash } from './auth/flash';
import { fakeAuth } from './test/auth';
import { orgItem, user } from './test/fixtures';
import { jsonResponse, mockApi } from './test/mock-api';
import { renderWithProviders } from './test/render';

afterEach(() => clearFlash());

const signedInApi = () => mockApi({ 'GET /api/v1/me': () => jsonResponse(user()), 'GET /api/v1/me/orgs': () => jsonResponse({ items: [orgItem()] }) });

describe('rotas', () => {
  it('endereço desconhecido mostra a página 404 simples, com caminho de volta', () => {
    renderWithProviders(<App />, { route: '/uma/rota/que/nao/existe' });
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/');
  });

  it('com sessão, a raiz abre o Início dentro do layout do portal', async () => {
    signedInApi();
    renderWithProviders(<App />, { route: '/' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para o conteúdo' })).toHaveAttribute('href', '#conteudo');
    expect(screen.getByRole('button', { name: /Aparência/ })).toBeInTheDocument();
  });

  it('sem sessão, qualquer tela do portal leva para a entrada do Core e volta para a mesma tela', async () => {
    const { auth } = renderWithProviders(<App />, { route: '/seguranca', auth: fakeAuth({ signedIn: false }) });
    await waitFor(() => expect(auth.login).toHaveBeenCalledWith('/seguranca'));
    expect(auth.login).toHaveBeenCalledTimes(1);
  });

  it('depois de sair, mostra "Você saiu" em vez de jogar direto no login', async () => {
    setFlash({ message: 'saiu' });
    const { auth } = renderWithProviders(<App />, { route: '/', auth: fakeAuth({ signedIn: false }) });
    expect(await screen.findByRole('heading', { level: 1, name: 'Você saiu da sua conta' })).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('"Sair e entrar com outra conta": depois do logout vai direto ao login e volta para o convite', async () => {
    setFlash({ returnTo: '/convite/abc' });
    const { auth } = renderWithProviders(<App />, { route: '/', auth: fakeAuth({ signedIn: false }) });
    await waitFor(() => expect(auth.login).toHaveBeenCalledWith('/convite/abc'));
  });
});
