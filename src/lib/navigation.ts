/**
 * Navegação para fora do SPA (voltar ao app depois do login). Fica atrás de um objeto para os testes poderem trocar
 * `assign` sem mexer em `window.location` (que o jsdom não deixa sobrescrever).
 */
export const navigation = {
  assign(url: string): void {
    window.location.assign(url);
  },
};
