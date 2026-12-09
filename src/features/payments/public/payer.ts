import { z } from 'zod';
import { documentIssue, documentTypeOf, onlyDigits } from '@/lib/document';
import { phoneDigits } from '@/lib/phone';
import type { PayBody } from '../types';

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const;

/**
 * Dados de quem paga. Ficam SÓ na memória do formulário: nada vai para localStorage, sessionStorage, URL ou log, e o
 * formulário some (com os dados) quando o pagamento termina.
 */
export const payerSchema = z
  .object({
    method: z.enum(['PIX', 'BOLETO']),
    name: z.string().trim().min(2, 'Informe o seu nome.').max(160, 'Nome muito longo.'),
    document: z.string().superRefine((v, ctx) => {
      if (onlyDigits(v).length === 0) ctx.addIssue({ code: 'custom', message: 'Informe o seu CPF ou CNPJ.' });
      else {
        const issue = documentIssue(v);
        if (issue) ctx.addIssue({ code: 'custom', message: issue });
      }
    }),
    email: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Confira o e-mail.'),
    phone: z.string().refine((v) => v === '' || [10, 11].includes(phoneDigits(v).length), 'Confira o telefone (com DDD).'),
    zip: z.string(),
    street: z.string().trim().max(120, 'Texto muito longo.'),
    number: z.string().trim().max(20, 'Texto muito longo.'),
    complement: z.string().trim().max(60, 'Texto muito longo.'),
    neighborhood: z.string().trim().max(80, 'Texto muito longo.'),
    city: z.string().trim().max(80, 'Texto muito longo.'),
    state: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.method === 'PIX') requirePixEmail(v, ctx);
    if (v.method === 'BOLETO') requireBoletoAddress(v, ctx);
  });

// O Mercado Pago recusa o Pix sem e-mail do pagador; no boleto o e-mail segue opcional.
function requirePixEmail(v: { email: string }, ctx: z.RefinementCtx): void {
  if (v.email === '') ctx.addIssue({ code: 'custom', path: ['email'], message: 'Informe o e-mail para pagar com Pix.' });
}

/** O endereço só é pedido no boleto. */
function requireBoletoAddress(v: Record<'zip' | 'street' | 'number' | 'neighborhood' | 'city' | 'state', string>, ctx: z.RefinementCtx): void {
  const need = (field: 'street' | 'number' | 'neighborhood' | 'city', message: string) => {
    if (v[field] === '') ctx.addIssue({ code: 'custom', path: [field], message });
  };
  if (onlyDigits(v.zip).length !== 8) ctx.addIssue({ code: 'custom', path: ['zip'], message: 'Informe o CEP com 8 números.' });
  need('street', 'Informe a rua.');
  need('number', 'Informe o número (ou S/N).');
  need('neighborhood', 'Informe o bairro.');
  need('city', 'Informe a cidade.');
  if (!(UFS as readonly string[]).includes(v.state)) ctx.addIssue({ code: 'custom', path: ['state'], message: 'Escolha o estado.' });
}
export type PayerValues = z.infer<typeof payerSchema>;

export const emptyPayer = (method: PayerValues['method']): PayerValues => ({ method, name: '', document: '', email: '', phone: '', zip: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' });

/** Corpo do `POST …/pay`: só dígitos no documento e no CEP, telefone em `+55…`, endereço só no boleto. */
export function buildPayBody(v: PayerValues): PayBody {
  const documentNumber = onlyDigits(v.document);
  const phone = phoneDigits(v.phone);
  const type = documentTypeOf(documentNumber);
  return {
    method: v.method,
    payer: {
      name: v.name.trim(),
      ...(type ? { document: { type, number: documentNumber } } : {}),
      ...(v.email.trim() ? { email: v.email.trim() } : {}),
      ...(phone ? { phone: `+55${phone}` } : {}),
      ...(v.method === 'BOLETO'
        ? {
            address: {
              street: v.street.trim(),
              number: v.number.trim(),
              ...(v.complement.trim() ? { complement: v.complement.trim() } : {}),
              neighborhood: v.neighborhood.trim(),
              city: v.city.trim(),
              state: v.state,
              zipCode: onlyDigits(v.zip),
            },
          }
        : {}),
    },
  };
}

export type PayerField = Exclude<keyof PayerValues, 'method'>;

/** Caminho do erro do servidor (`payer.document.number`…) → campo do formulário. */
const FIELD_OF_PATH: Record<string, PayerField> = {
  'payer.name': 'name',
  'payer.document': 'document',
  'payer.document.type': 'document',
  'payer.document.number': 'document',
  'payer.email': 'email',
  'payer.phone': 'phone',
  'payer.address': 'zip',
  'payer.address.zipCode': 'zip',
  'payer.address.street': 'street',
  'payer.address.number': 'number',
  'payer.address.complement': 'complement',
  'payer.address.neighborhood': 'neighborhood',
  'payer.address.city': 'city',
  'payer.address.state': 'state',
};

/** Rótulo em português de cada campo, para quando o servidor não manda uma frase usável. */
export const PAYER_LABEL: Record<PayerField, string> = {
  name: 'o nome',
  document: 'o CPF ou CNPJ',
  email: 'o e-mail',
  phone: 'o telefone',
  zip: 'o CEP',
  street: 'a rua',
  number: 'o número',
  complement: 'o complemento',
  neighborhood: 'o bairro',
  city: 'a cidade',
  state: 'o estado',
};

/**
 * Erros 422 do servidor (`errors[].path = payer.*`) → mensagem por campo, sempre com o rótulo em português (o texto que vem do
 * servidor pode ser técnico ou em outro idioma, então não vai para a tela). Caminho desconhecido conta em `unmapped`.
 */
export function mapPayerErrors(errors: ReadonlyArray<{ path: string; message: string }>): { fields: Partial<Record<PayerField, string>>; unmapped: number } {
  const fields: Partial<Record<PayerField, string>> = {};
  let unmapped = 0;
  for (const issue of errors) {
    const field = FIELD_OF_PATH[issue.path];
    if (!field) {
      unmapped += 1;
      continue;
    }
    fields[field] ??= `Confira ${PAYER_LABEL[field]}: o pagamento não aceitou este dado.`;
  }
  return { fields, unmapped };
}
