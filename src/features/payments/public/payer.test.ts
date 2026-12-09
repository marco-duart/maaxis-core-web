import { describe, expect, it } from 'vitest';
import { buildPayBody, emptyPayer, mapPayerErrors, payerSchema, type PayerValues } from './payer';
import { qrImageSource, safeHttpsUrl } from './safe';

// CPF e CNPJ de teste geram dígitos verificadores válidos, sem ser de ninguém (calculados aqui, em runtime)
function cpfFrom(base: string): string {
  const d = base.split('').map(Number);
  const dv = (n: number[], start: number) => {
    const sum = n.reduce((a, v, i) => a + v * (start - i), 0) % 11;
    return sum < 2 ? 0 : 11 - sum;
  };
  const d1 = dv(d, 10);
  const d2 = dv([...d, d1], 11);
  return `${base}${d1}${d2}`;
}
const VALID_CPF = cpfFrom('123456789');

const person = (over: Partial<PayerValues> = {}): PayerValues => ({ ...emptyPayer('PIX'), name: 'Maria Teste', document: VALID_CPF, ...over });

describe('dados de quem paga', () => {
  it('Pix: nome, documento e e-mail são obrigatórios; o endereço não é pedido', () => {
    expect(payerSchema.safeParse(person({ email: 'a@exemplo.com' })).success).toBe(true);
  });

  it('Pix sem e-mail (vazio ou só espaços) é recusado no campo do e-mail; com e-mail malformado também', () => {
    for (const email of ['', '   ']) {
      const result = payerSchema.safeParse(person({ email }));
      expect(result.success ? [] : result.error.issues.map((i) => [i.path[0], i.message])).toEqual([['email', 'Informe o e-mail para pagar com Pix.']]);
    }
    expect(payerSchema.safeParse(person({ email: 'sem-arroba' })).success).toBe(false);
  });

  it('boleto continua com o e-mail opcional', () => {
    const address = { zip: '74000-000', street: 'Rua 1', number: '10', neighborhood: 'Centro', city: 'Goiânia', state: 'GO' };
    expect(payerSchema.safeParse(person({ method: 'BOLETO', ...address })).success).toBe(true);
  });

  it('recusa CPF com dígito verificador errado e documento vazio', () => {
    const wrong = VALID_CPF.slice(0, 10) + String((Number(VALID_CPF[10]) + 1) % 10);
    expect(payerSchema.safeParse(person({ document: wrong })).success).toBe(false);
    expect(payerSchema.safeParse(person({ document: '' })).success).toBe(false);
    expect(payerSchema.safeParse(person({ document: '111.111.111-11' })).success).toBe(false);
  });

  it('boleto exige o endereço inteiro (menos o complemento)', () => {
    const result = payerSchema.safeParse(person({ method: 'BOLETO' }));
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['zip', 'street', 'number', 'neighborhood', 'city', 'state']));
    expect(paths).not.toContain('complement');
  });

  it('monta o corpo com só dígitos, telefone +55 e sem endereço no Pix', () => {
    const body = buildPayBody(person({ document: VALID_CPF.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'), phone: '(62) 99999-1234', email: ' a@exemplo.com ' }));
    expect(body).toEqual({ method: 'PIX', payer: { name: 'Maria Teste', document: { type: 'CPF', number: VALID_CPF }, email: 'a@exemplo.com', phone: '+5562999991234' } });
  });

  it('boleto leva o endereço com CEP só em dígitos', () => {
    const body = buildPayBody(person({ method: 'BOLETO', zip: '74000-000', street: 'Rua 1', number: '10', neighborhood: 'Centro', city: 'Goiânia', state: 'GO' }));
    expect(body.payer.address).toEqual({ street: 'Rua 1', number: '10', neighborhood: 'Centro', city: 'Goiânia', state: 'GO', zipCode: '74000000' });
  });

  it('erros 422 do servidor apontam o campo e ganham rótulo em português', () => {
    const { fields, unmapped } = mapPayerErrors([
      { path: 'payer.document.number', message: 'invalid cpf' },
      { path: 'payer.address', message: 'required' },
      { path: 'payer.outra.coisa', message: 'x' },
    ]);
    expect(fields.document).toBe('Confira o CPF ou CNPJ: o pagamento não aceitou este dado.');
    expect(fields.zip).toBe('Confira o CEP: o pagamento não aceitou este dado.');
    expect(unmapped).toBe(1);
  });

  it('erro 422 de payer.email (Pix sem e-mail) cai no campo do e-mail', () => {
    const { fields, unmapped } = mapPayerErrors([{ path: 'payer.email', message: 'required for PIX' }]);
    expect(fields.email).toBe('Confira o e-mail: o pagamento não aceitou este dado.');
    expect(unmapped).toBe(0);
  });
});

describe('endereços e imagens vindos de fora', () => {
  it('só abre o PDF do boleto em https', () => {
    expect(safeHttpsUrl('https://exemplo.test/b.pdf')).toBe('https://exemplo.test/b.pdf');
    expect(safeHttpsUrl('http://exemplo.test/b.pdf')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl(undefined)).toBeNull();
    expect(safeHttpsUrl('não é endereço')).toBeNull();
  });

  it('só aceita base64 de verdade para o QR', () => {
    expect(qrImageSource('iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(qrImageSource('abc" onerror="x')).toBeNull();
    expect(qrImageSource(undefined)).toBeNull();
  });
});
