import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '@/App';
import { clearFlash } from '@/auth/flash';
import { useToastStore } from '@/stores/toast.store';
import { ORG_ID, orgItem, organization, user, type OrgItemOver } from '@/test/fixtures';
import { jsonResponse, mockApi, problem } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';

afterEach(() => {
  clearFlash();
  useToastStore.setState({ toasts: [] });
});

const ORG = `/api/v1/orgs/${ORG_ID}`;

function setup(over: OrgItemOver = {}, extra: Parameters<typeof mockApi>[0] = {}) {
  let item = orgItem(over);
  const api = mockApi({
    'GET /api/v1/me': () => jsonResponse(user()),
    'GET /api/v1/me/orgs': () => jsonResponse({ items: [item] }),
    'GET /api/v1/legal/active': () => jsonResponse({ items: [{ id: '00000000-0000-4000-8000-000000000003', kind: 'ORG_TERMS', version: '1', title: 'Termos', url: 'https://ma-axis.com.br/termos-empresa' }] }),
    ...extra,
  });
  return { api, setItem: (next: OrgItemOver) => (item = orgItem(next)) };
}

describe('dados da empresa', () => {
  it('dono edita e salva com If-Match da versão que leu', async () => {
    const { api } = setup({}, { [`PATCH ${ORG}`]: () => jsonResponse(organization({ name: 'Pastelaria Nova', version: 4 })) });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    const name = await screen.findByLabelText(/Nome do negócio/);
    await user_.clear(name);
    await user_.type(name, 'Pastelaria Nova');
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Dados salvos.');
    const sent = api.last(`PATCH ${ORG}`);
    expect(sent?.headers.get('if-match')).toBe('"3"');
    expect(sent?.body).toMatchObject({ name: 'Pastelaria Nova', whatsapp: '62999991234', email: null, address: null });
  });

  it('versão desatualizada (412): avisa, recarrega e mostra os dados atuais', async () => {
    const { api, setItem } = setup({}, { [`PATCH ${ORG}`]: () => problem(412, 'VERSION_CONFLICT') });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    const name = await screen.findByLabelText(/Nome do negócio/);
    await user_.type(name, ' X');
    setItem({ organization: { name: 'Nome que outra pessoa salvou', version: 4 } }); // outra pessoa mexeu enquanto isso
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Alguém mudou esses dados agora há pouco. Recarregamos para você.');
    await waitFor(() => expect(screen.getByLabelText(/Nome do negócio/)).toHaveValue('Nome que outra pessoa salvou'));
    expect(api.count('GET /api/v1/me/orgs')).toBeGreaterThanOrEqual(2);
  });

  it('CPF/CNPJ inválido não chega ao Core', async () => {
    const { api } = setup();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    await user_.type(await screen.findByLabelText(/CPF ou CNPJ/), '52998224726');
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('CPF inválido.')).toBeInTheDocument();
    expect(api.count(`PATCH ${ORG}`)).toBe(0);
  });

  it('documento já gravado fica só para leitura, com o caminho para trocar', async () => {
    setup({ organization: { documentType: 'CPF', document: '52998224725' } });
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    const document = await screen.findByLabelText(/CPF ou CNPJ/);
    expect(document).toHaveValue('529.982.247-25');
    expect(document).toHaveAttribute('readonly');
    expect(screen.getByText('Para trocar o documento, fale com o Suporte Axis.')).toBeInTheDocument();
  });

  it('documento de outro dono já cadastrado (409): mensagem em português', async () => {
    setup({}, { [`PATCH ${ORG}`]: () => problem(409, 'ORG_DOCUMENT_TAKEN') });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    await user_.type(await screen.findByLabelText(/CPF ou CNPJ/), '52998224725');
    await user_.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe uma empresa cadastrada com esse CPF ou CNPJ.');
  });

  it('o CEP preenche rua, bairro, cidade e estado', async () => {
    setup({}, { 'GET https://viacep.com.br/ws/74000000/json/': () => jsonResponse({ logradouro: 'Rua 1', bairro: 'Centro', localidade: 'Goiânia', uf: 'GO' }) });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    await user_.type(await screen.findByLabelText('CEP'), '74000000');
    await waitFor(() => expect(screen.getByLabelText('Rua')).toHaveValue('Rua 1'));
    expect(screen.getByLabelText('Bairro')).toHaveValue('Centro');
    expect(screen.getByLabelText('Cidade')).toHaveValue('Goiânia');
    expect(screen.getByLabelText('Estado')).toHaveValue('GO');
  });

  it('CEP que o ViaCEP não acha (ou bloqueado): só avisa, e a pessoa digita à mão', async () => {
    setup({}, { 'GET https://viacep.com.br/ws/74000000/json/': () => jsonResponse({ erro: true }) });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
    await user_.type(await screen.findByLabelText('CEP'), '74000000');
    expect(await screen.findByText('Não achamos esse CEP. Preencha o endereço à mão.')).toBeInTheDocument();
    expect(screen.getByLabelText('Rua')).toBeEnabled();
  });

  describe('quem é só da equipe (MEMBER)', () => {
    const member: OrgItemOver = { membership: { role: 'MEMBER', appRoles: { dita: 'staff' } } };

    it('vê tudo, não altera nada, e o documento vem escondido', async () => {
      setup(member);
      renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
      expect(await screen.findByLabelText(/Nome do negócio/)).toHaveAttribute('readonly');
      expect(screen.getByText('Só o dono e os administradores veem o CPF/CNPJ.')).toBeInTheDocument();
      expect(screen.getByText(/Você é da equipe desta empresa/)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Escolher logo' })).toBeDisabled();
    });

    it('o menu da empresa não mostra Equipe nem Suporte', async () => {
      setup(member);
      renderWithProviders(<App />, { route: `/empresas/${ORG_ID}` });
      await screen.findByRole('navigation', { name: /Menu da empresa/ });
      expect(screen.getByRole('link', { name: 'Aplicativos' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Plano' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Equipe' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Suporte' })).toBeNull();
    });
  });

  it('empresa que não é da pessoa: "Empresa não encontrada"', async () => {
    setup();
    renderWithProviders(<App />, { route: '/empresas/00000000-0000-4000-8000-0000000000ff' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Empresa não encontrada' })).toBeInTheDocument();
  });
});

describe('cadastrar o negócio', () => {
  const fillMinimum = async (user_: ReturnType<typeof userEvent.setup>) => {
    await user_.type(await screen.findByLabelText(/Nome do negócio/), 'Pastelaria do Zé');
    await user_.type(screen.getByLabelText(/WhatsApp do negócio/), '62999991234');
  };

  it('exige aceitar os Termos da empresa e não chama o Core sem isso', async () => {
    const { api } = setup();
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/empresas/nova' });
    await fillMinimum(user_);
    await user_.click(screen.getByRole('button', { name: 'Cadastrar o meu negócio' }));
    expect(await screen.findByText('Marque para continuar.')).toBeInTheDocument();
    expect(api.count('POST /api/v1/orgs')).toBe(0);
  });

  it('cria com aceite dos Termos, ativa os apps marcados e abre a empresa nova', async () => {
    const created = orgItem({ organization: { name: 'Pastelaria do Zé' } });
    const { api } = setup({}, { 'POST /api/v1/orgs': () => jsonResponse({ organization: created.organization, membership: created.membership, entitlement: created.entitlement }, 201) });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/empresas/nova' });
    await fillMinimum(user_);
    await user_.click(screen.getByRole('checkbox', { name: 'Dita' }));
    await user_.click(screen.getByRole('checkbox', { name: /Li e aceito/ }));
    expect(await screen.findByRole('link', { name: 'os Termos de Uso da empresa' })).toHaveAttribute('href', 'https://ma-axis.com.br/termos-empresa');
    await user_.click(screen.getByRole('button', { name: 'Cadastrar o meu negócio' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Pastelaria do Zé' })).toBeInTheDocument();
    expect(api.last('POST /api/v1/orgs')?.body).toEqual({
      name: 'Pastelaria do Zé', whatsapp: '62999991234', brand: { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' }, activateApps: ['dita'], acceptOrgTerms: true,
    });
  });

  it('limite do plano: cartão do Suporte Axis', async () => {
    setup({}, { 'POST /api/v1/orgs': () => problem(403, 'PLAN_LIMIT') });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/empresas/nova' });
    await fillMinimum(user_);
    await user_.click(screen.getByRole('checkbox', { name: /Li e aceito/ }));
    await user_.click(screen.getByRole('button', { name: 'Cadastrar o meu negócio' }));
    expect(await screen.findByText('Você chegou ao limite de empresas do plano gratuito.')).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: 'Quero o Suporte Axis' });
    expect(cta.getAttribute('href')).toContain('https://wa.me/5500000000000?text=');
    expect(decodeURIComponent(cta.getAttribute('href') ?? '')).toContain('Quero contratar o Suporte Axis para a empresa Pastelaria do Zé.');
  });

  it('envio de logo desligado no Core (503): "O envio de imagens está indisponível agora."', async () => {
    setup({}, { 'POST /api/v1/uploads/cloudinary-signature': () => problem(503, 'SERVICE_UNAVAILABLE') });
    const user_ = userEvent.setup();
    renderWithProviders(<App />, { route: '/empresas/nova' });
    await screen.findByLabelText(/Nome do negócio/);
    await user_.upload(screen.getByLabelText('Escolher a imagem do logo'), new File(['x'], 'logo.png', { type: 'image/png' }));
    expect(await screen.findByText('O envio de imagens está indisponível agora.')).toBeInTheDocument();
  });
});
