import { ApiError, type ClientErrorCode } from './errors';

// Texto para o comerciante leigo: sem "token", "OIDC", "organização" nem códigos. `Record` sobre o tipo gerado do OpenAPI:
// se o Core ganhar um código novo, `npm run api:types` faz este arquivo deixar de compilar até alguém escrever a mensagem.
const MESSAGES: Record<ClientErrorCode, string> = {
  VALIDATION_ERROR: 'Confira os campos marcados e tente de novo.',
  UNAUTHENTICATED: 'Sua sessão terminou. Entre de novo para continuar.',
  INVALID_CREDENTIALS: 'E-mail ou senha não conferem.',
  FORBIDDEN: 'Você não tem permissão para fazer isto.',
  PLAN_LIMIT: 'Isto passa do limite do seu plano.',
  NOT_FOUND: 'Não encontramos o que você procurava.',
  VERSION_CONFLICT: 'Alguém mudou esses dados agora há pouco. Atualizamos a tela para você.',
  EMAIL_TAKEN: 'Já existe uma conta com esse e-mail.',
  ORG_DOCUMENT_TAKEN: 'Já existe uma empresa cadastrada com esse CPF ou CNPJ.',
  NOT_A_MEMBER: 'Você não faz parte desta empresa.',
  EMAIL_NOT_VERIFIED: 'Confirme o seu e-mail para continuar.',
  ALREADY_MEMBER: 'Esta pessoa já faz parte da empresa.',
  LAST_OWNER: 'A empresa precisa ter pelo menos um dono.',
  OWNER_MUST_TRANSFER: 'Antes de excluir a conta, passe a empresa para outra pessoa.',
  APP_NOT_ACTIVE: 'Este aplicativo não está ativo na empresa.',
  ORG_SUSPENDED: 'Esta empresa está suspensa. Fale com a equipe Maaxis.',
  INVALID_TOKEN: 'Este link expirou ou já foi usado.',
  IDEMPOTENCY_CONFLICT: 'Este pedido já foi feito com outros dados. Tente de novo.',
  STOCK_NOT_TRACKED: 'Este produto não controla estoque.',
  PAYMENTS_NOT_ACTIVE: 'Os recebimentos ainda não estão ligados nesta empresa.',
  PAYMENTS_IN_PROGRESS: 'Já estamos conectando o Mercado Pago. Espere um minuto e olhe de novo.',
  INVALID_STATE: 'A situação mudou e isto não dá mais para fazer. Atualizamos a tela.',
  INTERACTION_EXPIRED: 'Este link de entrada expirou. Volte ao aplicativo e toque em Entrar de novo.',
  RATE_LIMITED: 'Muitas tentativas. Espere um pouco e tente de novo.',
  SERVICE_UNAVAILABLE: 'Este serviço está indisponível agora. Tente mais tarde.',
  INTERNAL: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
  NETWORK: 'Sem conexão com a internet. Confira e tente de novo.',
  HTTP_ERROR: 'Algo deu errado. Tente de novo em instantes.',
};

export type MessageOverrides = Partial<Record<ClientErrorCode, string>>;

const minutesText = (seconds: number): string => {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return minutes === 1 ? '1 minuto' : `${minutes} minutos`;
};

/**
 * Mensagem em português para mostrar na tela. Cada tela passa `overrides` quando o contexto pede um texto mais preciso
 * (ex.: no login `RATE_LIMITED` fala em redefinir a senha). Erro que não é `ApiError` vira a mensagem genérica.
 */
export function friendlyMessage(error: unknown, overrides: MessageOverrides = {}): string {
  if (!(error instanceof ApiError)) return MESSAGES.HTTP_ERROR;
  const custom = overrides[error.code];
  if (custom) return custom;
  if (error.code === 'RATE_LIMITED' && error.retryAfterSeconds) return `Muitas tentativas. Espere ${minutesText(error.retryAfterSeconds)} e tente de novo.`;
  return MESSAGES[error.code] ?? MESSAGES.HTTP_ERROR;
}
