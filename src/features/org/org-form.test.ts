import { describe, expect, it } from 'vitest';
import type { components } from '@/api/schema';
import { buildCreateBody, buildPatchBody, createOrgFormSchema, emptyOrgValues, orgFormSchema, orgToValues, type OrgFormValues } from './org-form';

type Organization = components['schemas']['Organization'];

const valid = (over: Partial<OrgFormValues> = {}): OrgFormValues => ({ ...emptyOrgValues(), name: 'Pastelaria do Zé', whatsapp: '(62) 99999-1234', acceptTerms: true, ...over });

const org = (over: Partial<Organization> = {}): Organization => ({
  id: 'o1', name: 'Pastelaria do Zé', legalName: null, documentType: null, document: null, whatsapp: '+5562999991234', email: null, description: null, address: null,
  logoUrl: null, logoPublicId: null, brand: { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' }, status: 'ACTIVE', supportAccessAllowed: false, apps: [],
  payments: { status: 'NONE', axisTenantId: null, methods: [] }, createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', version: 3, ...over,
});

describe('validação do formulário da empresa', () => {
  it('só o nome e o WhatsApp são obrigatórios', () => {
    expect(orgFormSchema.safeParse(valid()).success).toBe(true);
    const empty = orgFormSchema.safeParse(emptyOrgValues());
    expect(empty.success).toBe(false);
    expect(empty.error?.issues.map((i) => i.path[0])).toEqual(expect.arrayContaining(['name', 'whatsapp']));
  });

  it('confere CPF/CNPJ, e-mail, CEP e sigla do estado', () => {
    const issues = (over: Partial<OrgFormValues>) => orgFormSchema.safeParse(valid(over)).error?.issues.map((i) => [i.path[0], i.message]);
    expect(issues({ document: '529.982.247-26' })).toEqual([['document', 'CPF inválido.']]);
    expect(issues({ email: 'sem-arroba' })).toEqual([['email', 'Confira o e-mail.']]);
    expect(issues({ zip: '123' })).toEqual([['zip', 'CEP com 8 números.']]);
    expect(issues({ state: 'Goiás' })).toEqual([['state', 'Use a sigla do estado (GO).']]);
    expect(issues({ primaryColor: 'verde' })).toEqual([['primaryColor', 'Escolha uma cor.']]);
  });

  it('criar exige o aceite dos Termos da empresa', () => {
    const result = createOrgFormSchema.safeParse(valid({ acceptTerms: false }));
    expect(result.error?.issues.map((i) => [i.path[0], i.message])).toEqual([['acceptTerms', 'Marque para continuar.']]);
    expect(createOrgFormSchema.safeParse(valid()).success).toBe(true);
  });
});

describe('corpo da criação', () => {
  it('manda só o que foi preenchido, com WhatsApp e documento em dígitos', () => {
    const body = buildCreateBody(valid({ document: '11.222.333/0001-81', zip: '74000-000', city: 'Goiânia', state: 'go', activateApps: ['dita'] }), null);
    expect(body).toEqual({
      name: 'Pastelaria do Zé', whatsapp: '62999991234', documentType: 'CNPJ', document: '11222333000181',
      address: { city: 'Goiânia', state: 'GO', zip: '74000000' },
      brand: { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' }, activateApps: ['dita'], acceptOrgTerms: true,
    });
  });

  it('sem endereço, e-mail, descrição nem logo: nenhuma dessas chaves vai (o Core recusa texto vazio)', () => {
    const body = buildCreateBody(valid(), null);
    for (const key of ['address', 'email', 'description', 'legalName', 'logoUrl', 'document', 'documentType']) expect(body).not.toHaveProperty(key);
  });

  it('leva o logo enviado', () => {
    expect(buildCreateBody(valid(), { url: 'https://res.cloudinary.com/m/logo.jpg', publicId: 'maaxis/orgs/logo' })).toMatchObject({ logoUrl: 'https://res.cloudinary.com/m/logo.jpg', logoPublicId: 'maaxis/orgs/logo' });
  });
});

describe('corpo da edição', () => {
  it('campo opcional apagado vira nulo; endereço vazio vira nulo', () => {
    const body = buildPatchBody(valid({ email: '', description: '', legalName: '' }), null, org({ email: 'a@b.com', description: 'x', address: { street: 'Rua 1', number: null, complement: null, district: null, city: null, state: null, zip: null, lat: null, lng: null } }));
    expect(body).toMatchObject({ email: null, description: null, legalName: null, address: null });
  });

  it('o documento só vai se a empresa ainda não tem', () => {
    expect(buildPatchBody(valid({ document: '529.982.247-25' }), null, org())).toMatchObject({ documentType: 'CPF', document: '52998224725' });
    const withDocument = buildPatchBody(valid({ document: '529.982.247-25' }), null, org({ documentType: 'CPF', document: '52998224725' }));
    expect(withDocument).not.toHaveProperty('document');
    expect(withDocument).not.toHaveProperty('documentType');
  });

  it('o logo só vai se mudou', () => {
    const current = org({ logoUrl: 'https://res.cloudinary.com/m/a.jpg', logoPublicId: 'a' });
    expect(buildPatchBody(valid(), { url: 'https://res.cloudinary.com/m/a.jpg', publicId: 'a' }, current)).not.toHaveProperty('logoUrl');
    expect(buildPatchBody(valid(), { url: 'https://res.cloudinary.com/m/b.jpg', publicId: 'b' }, current)).toMatchObject({ logoUrl: 'https://res.cloudinary.com/m/b.jpg', logoPublicId: 'b' });
  });

  it('os valores iniciais mostram o que o Core guarda, com máscaras', () => {
    const values = orgToValues(org({ document: '11222333000181', documentType: 'CNPJ', address: { street: 'Rua 1', number: '10', complement: null, district: 'Centro', city: 'Goiânia', state: 'GO', zip: '74000000', lat: null, lng: null } }));
    expect(values).toMatchObject({ document: '11.222.333/0001-81', whatsapp: '(62) 99999-1234', zip: '74000-000', street: 'Rua 1', state: 'GO' });
  });
});
