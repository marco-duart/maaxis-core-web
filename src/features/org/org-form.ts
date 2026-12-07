import { z } from 'zod';
import type { components, operations } from '@/api/schema';
import { ORG_APP_KEYS } from '@/config/apps';
import { documentIssue, documentTypeOf, onlyDigits } from '@/lib/document';
import { formatCep } from '@/lib/cep';
import { formatDocument } from '@/lib/document';
import { formatPhone, phoneDigits } from '@/lib/phone';

type Organization = components['schemas']['Organization'];
export type CreateOrgBody = operations['postOrgs']['requestBody']['content']['application/json'];
export type PatchOrgBody = operations['patchOrgsById']['requestBody']['content']['application/json'];
type AddressBody = NonNullable<CreateOrgBody['address']>;

const HEX = /^#[0-9a-f]{6}$/i;
const optional = (max: number, message: string) => z.string().trim().max(max, message);

export const orgFormSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do negócio.').max(120, 'Nome muito longo.'),
  legalName: optional(200, 'Nome muito longo.'),
  document: z.string().superRefine((v, ctx) => {
    const issue = documentIssue(v);
    if (issue) ctx.addIssue({ code: 'custom', message: issue });
  }),
  whatsapp: z.string().refine((v) => [10, 11].includes(phoneDigits(v).length), 'Confira o WhatsApp (com DDD).'),
  email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Confira o e-mail.'),
  description: optional(500, 'Use no máximo 500 letras.'),
  zip: z.string().refine((v) => v === '' || onlyDigits(v).length === 8, 'CEP com 8 números.'),
  street: optional(150, 'Texto muito longo.'),
  number: optional(20, 'Texto muito longo.'),
  complement: optional(100, 'Texto muito longo.'),
  district: optional(100, 'Texto muito longo.'),
  city: optional(100, 'Texto muito longo.'),
  state: z.string().refine((v) => v === '' || /^[A-Za-z]{2}$/.test(v), 'Use a sigla do estado (GO).'),
  primaryColor: z.string().regex(HEX, 'Escolha uma cor.'),
  secondaryColor: z.string().regex(HEX, 'Escolha uma cor.'),
  activateApps: z.array(z.enum(ORG_APP_KEYS)),
  acceptTerms: z.boolean(),
});
export type OrgFormValues = z.infer<typeof orgFormSchema>;

/** Na criação é obrigatório aceitar os Termos da empresa (§5.11). Na edição o campo não existe. */
export const createOrgFormSchema = orgFormSchema.refine((v) => v.acceptTerms, { path: ['acceptTerms'], message: 'Marque para continuar.' });

export const DEFAULT_COLORS = { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' } as const;

export function emptyOrgValues(): OrgFormValues {
  return { name: '', legalName: '', document: '', whatsapp: '', email: '', description: '', zip: '', street: '', number: '', complement: '', district: '', city: '', state: '', ...DEFAULT_COLORS, activateApps: [], acceptTerms: false };
}

/** Valores iniciais do formulário de edição, a partir do que o Core devolveu. */
export function orgToValues(org: Organization): OrgFormValues {
  const a = org.address;
  return {
    name: org.name,
    legalName: org.legalName ?? '',
    document: org.document ? formatDocument(org.document) : '',
    whatsapp: formatPhone(org.whatsapp),
    email: org.email ?? '',
    description: org.description ?? '',
    zip: a?.zip ? formatCep(a.zip) : '',
    street: a?.street ?? '',
    number: a?.number ?? '',
    complement: a?.complement ?? '',
    district: a?.district ?? '',
    city: a?.city ?? '',
    state: a?.state ?? '',
    primaryColor: org.brand.primaryColor,
    secondaryColor: org.brand.secondaryColor,
    activateApps: [],
    acceptTerms: false,
  };
}

export interface LogoValue {
  url: string;
  publicId: string;
}

/** Só as chaves preenchidas: o Core recusa texto vazio em campos como a sigla do estado. */
function addressOf(v: OrgFormValues): AddressBody | null {
  const address: AddressBody = {};
  const put = <K extends keyof AddressBody>(key: K, value: AddressBody[K] | '') => {
    if (value !== '' && value !== undefined) address[key] = value;
  };
  put('street', v.street.trim());
  put('number', v.number.trim());
  put('complement', v.complement.trim());
  put('district', v.district.trim());
  put('city', v.city.trim());
  put('state', v.state.trim().toUpperCase());
  put('zip', onlyDigits(v.zip));
  return Object.keys(address).length > 0 ? address : null;
}

export function buildCreateBody(v: OrgFormValues, logo: LogoValue | null): CreateOrgBody {
  const body: CreateOrgBody = {
    name: v.name.trim(),
    whatsapp: phoneDigits(v.whatsapp),
    brand: { primaryColor: v.primaryColor, secondaryColor: v.secondaryColor },
    activateApps: v.activateApps,
    acceptOrgTerms: true,
  };
  if (v.legalName.trim()) body.legalName = v.legalName.trim();
  const type = documentTypeOf(v.document);
  if (type) {
    body.documentType = type;
    body.document = onlyDigits(v.document);
  }
  if (v.email.trim()) body.email = v.email.trim();
  if (v.description.trim()) body.description = v.description.trim();
  const address = addressOf(v);
  if (address) body.address = address;
  if (logo) {
    body.logoUrl = logo.url;
    body.logoPublicId = logo.publicId;
  }
  return body;
}

/**
 * Edição: o que a pessoa vê vira o que o Core guarda (campo opcional apagado manda `null`). O documento só vai quando a
 * empresa ainda não tem um (depois de gravado só o suporte da Maaxis troca).
 */
export function buildPatchBody(v: OrgFormValues, logo: LogoValue | null, current: Organization): PatchOrgBody {
  const body: PatchOrgBody = {
    name: v.name.trim(),
    legalName: v.legalName.trim() || null,
    whatsapp: phoneDigits(v.whatsapp),
    email: v.email.trim() || null,
    description: v.description.trim() || null,
    address: addressOf(v),
    brand: { primaryColor: v.primaryColor, secondaryColor: v.secondaryColor },
  };
  const type = documentTypeOf(v.document);
  if (!current.document && type) {
    body.documentType = type;
    body.document = onlyDigits(v.document);
  }
  if (logo && logo.url !== current.logoUrl) {
    body.logoUrl = logo.url;
    body.logoPublicId = logo.publicId;
  }
  return body;
}
