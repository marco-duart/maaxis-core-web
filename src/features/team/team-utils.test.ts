import { describe, expect, it } from 'vitest';
import { inviteSchema } from './invite-schema';
import { accessChips, buildAppRoles, inviteWhatsappUrl, selectedApps } from './team-utils';

describe('acesso por aplicativo', () => {
  it('os chips mostram o papel em português, na ordem dos apps', () => {
    expect(accessChips({ profyla: 'recruiter', dita: 'staff', 'mostra-ai': 'partner' })).toEqual(['Dita: atendente', 'MostraAi: garçom', 'Profyla: recrutador']);
    expect(accessChips({})).toEqual([]);
  });

  it('marcar apps vira o valor que o Core espera, e volta', () => {
    expect(buildAppRoles(['dita', 'profyla'])).toEqual({ dita: 'staff', profyla: 'recruiter' });
    expect(selectedApps({ dita: 'staff', 'mostra-ai': 'partner' })).toEqual(['dita', 'mostra-ai']);
  });
});

describe('convite pelo WhatsApp', () => {
  it('monta o link com o número internacional e a mensagem pronta', () => {
    const url = new URL(inviteWhatsappUrl('(62) 99999-1234', 'Pastelaria do Zé', 'https://conta.ma-axis.com.br/convite/abc'));
    expect(url.origin + url.pathname).toBe('https://wa.me/5562999991234');
    expect(url.searchParams.get('text')).toBe('Olá! Você foi convidado para a empresa Pastelaria do Zé na Maaxis. Para aceitar, entre por este link: https://conta.ma-axis.com.br/convite/abc');
  });
});

describe('formulário de convite', () => {
  const base = { role: 'MEMBER', apps: [] } as const;
  it('por e-mail exige e-mail válido; por WhatsApp exige DDD e número', () => {
    expect(inviteSchema.safeParse({ ...base, via: 'email', email: 'ana@exemplo.com', phone: '' }).success).toBe(true);
    expect(inviteSchema.safeParse({ ...base, via: 'email', email: 'sem-arroba', phone: '' }).error?.issues[0]?.message).toBe('Confira o e-mail.');
    expect(inviteSchema.safeParse({ ...base, via: 'whatsapp', email: '', phone: '(62) 99999-1234' }).success).toBe(true);
    expect(inviteSchema.safeParse({ ...base, via: 'whatsapp', email: '', phone: '999' }).error?.issues[0]?.message).toBe('Confira o WhatsApp (com DDD).');
  });
});
