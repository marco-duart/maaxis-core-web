/**
 * GERADO por `npm run api:types` a partir de ../maaxis-core-server/docs/openapi-public.yaml. Não edite à mão.
 */

export interface paths {
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** O processo e o banco respondem */
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/account/forgot-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Pede o link de redefinição de senha (sempre 202, exista o e-mail ou não) */
        post: operations["postAccountForgotPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/account/reset-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Define a nova senha com o token do e-mail (derruba todas as sessões) */
        post: operations["postAccountResetPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/account/verify-email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Confirma o e-mail (ou conclui a troca de e-mail) com o token do link */
        post: operations["postAccountVerifyEmail"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/legal/active": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Documentos legais ativos (Termos da Conta, Privacidade, Termos da Organização) */
        get: operations["getLegalActive"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/invitations/{token}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Pré-visualiza um convite (nome da organização e dicas mascaradas do contato) */
        get: operations["getInvitationsByToken"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dados da conta logada */
        get: operations["getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Ajusta nome, WhatsApp e foto */
        patch: operations["patchMe"];
        trace?: never;
    };
    "/api/v1/me/password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Troca a senha (derruba todas as sessões) */
        post: operations["postMePassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/email": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Pede a troca de e-mail (o link vai para o endereço novo) */
        post: operations["postMeEmail"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Onde a conta está conectada (um item por app e aparelho) */
        get: operations["getMeSessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/sessions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Encerra uma sessão (apaga o grant, os tokens e o SSO daquele navegador) */
        delete: operations["deleteMeSessionsById"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/orgs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Organizações da pessoa, com papel, direito e aceite dos Termos da Organização */
        get: operations["getMeOrgs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/export": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Exportação dos dados da conta no Core (LGPD) */
        get: operations["getMeExport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/delete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Exclui a conta (anonimiza; pede a senha) */
        post: operations["postMeDelete"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cria a organização (a pessoa logada vira dona) */
        post: operations["postOrgs"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Lê a organização (quem é só MEMBER não vê o documento) */
        get: operations["getOrgsById"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Edita a organização (dono ou administrador) */
        patch: operations["patchOrgsById"];
        trace?: never;
    };
    "/api/v1/orgs/{id}/delete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Exclui a organização (só o dono; pede a senha e o nome exato) */
        post: operations["postOrgsByIdDelete"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/terms": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** O dono aceita os Termos da Organização (repetir não faz nada) */
        post: operations["postOrgsByIdTerms"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/entitlement": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Direito efetivo da organização */
        get: operations["getOrgsByIdEntitlement"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/apps/{app}/activate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ativa um app na organização */
        post: operations["postOrgsByIdAppsByAppActivate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/apps/{app}/deactivate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Desativa um app na organização */
        post: operations["postOrgsByIdAppsByAppDeactivate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/members": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Membros vigentes (dono, administrador ou suporte) */
        get: operations["getOrgsByIdMembers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/members/{userId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Remove um membro (ou a própria pessoa sai) */
        delete: operations["deleteOrgsByIdMembersByUserId"];
        options?: never;
        head?: never;
        /** Muda o papel e/ou os papéis por app de um membro */
        patch: operations["patchOrgsByIdMembersByUserId"];
        trace?: never;
    };
    "/api/v1/orgs/{id}/invitations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Convites da organização */
        get: operations["getOrgsByIdInvitations"];
        put?: never;
        /** Convida por e-mail ou WhatsApp */
        post: operations["postOrgsByIdInvitations"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/invitations/{invId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Revoga um convite pendente */
        delete: operations["deleteOrgsByIdInvitationsByInvId"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/invitations/{token}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Aceita o convite com a conta logada */
        post: operations["postInvitationsByTokenAccept"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Estado da conexão do Mercado Pago, métodos, último erro e o que falta para conectar (dono, administrador ou suporte) */
        get: operations["getOrgsByIdPayments"];
        /**
         * Conecta ou atualiza as credenciais do Mercado Pago da empresa (as credenciais vão ao axis-pay e não são guardadas)
         * @description Exige dita.payments, mostra-ai.payments ou payments.links (403 PLAN_LIMIT) e o documento da organização (422 em organization.document). Credencial recusada: 422 com mensagem amigável. Axis-pay fora do ar: 503.
         */
        put: operations["putOrgsByIdPayments"];
        post?: never;
        /** Desconecta: revoga a conexão no axis-pay (o histórico fica lá) e cancela os links ACTIVE */
        delete: operations["deleteOrgsByIdPayments"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payments/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Transações lidas do axis-pay (sem cópia no Core), com filtro por origem e totais do período (só na primeira página)
         * @description Janela de no máximo 90 dias (422). `MEMBER` não vê (403). Axis-pay fora do ar: 503 "Não foi possível carregar agora."
         */
        get: operations["getOrgsByIdPaymentsTransactions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payment-links": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Lista os links da organização (mais novos primeiro) */
        get: operations["getOrgsByIdPaymentLinks"];
        put?: never;
        /** Cria um link de uso único (Pix e/ou boleto) */
        post: operations["postOrgsByIdPaymentLinks"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payment-links/{linkId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Lê um link */
        get: operations["getOrgsByIdPaymentLinksByLinkId"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payment-links/{linkId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancela o link (e o Pix/boleto pendente no axis-pay) antes de pago */
        post: operations["postOrgsByIdPaymentLinksByLinkIdCancel"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/payment-links/{linkId}/refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Estorno total do link pago (só dono ou administrador); vira REFUNDED quando o axis-pay concluir */
        post: operations["postOrgsByIdPaymentLinksByLinkIdRefund"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/public/payment-links/{token}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dados da página /pagar/<token> (sem login; token inexistente é sempre 404 genérico) */
        get: operations["getPublicPaymentLinksByToken"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/public/payment-links/{token}/pay": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Gera o Pix ou boleto (200) ou aceita o pedido ainda em geração (202). Repetir devolve o mesmo pendente do mesmo método
         * @description Limite: 10 por hora por IP e 20 por link. Os dados de quem paga vão ao axis-pay e não ficam no Core. VALIDATION_ERROR do axis-pay é repassado com os campos (payer.*).
         */
        post: operations["postPublicPaymentLinksByTokenPay"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/webhooks/axis-pay": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Webhook do axis-pay (Standard Webhooks; fora de /api/v1; a assinatura é a autenticação)
         * @description Idempotente pelo webhook-id; nunca muda estado pelo corpo (confirma com GET /v1/payments/:id). Assinatura inválida ou fora da janela de 5 min: 401.
         */
        post: operations["postWebhooksAxisPay"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/orgs/{id}/support-access": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Liga ou desliga a permissão de acesso do Suporte Maaxis */
        patch: operations["patchOrgsByIdSupportAccess"];
        trace?: never;
    };
    "/api/v1/orgs/{id}/support-sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Sessões de suporte da organização */
        get: operations["getOrgsByIdSupportSessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/support/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A equipe Maaxis abre uma sessão de suporte (1 a 12 h) */
        post: operations["postSupportSessions"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/support/sessions/{id}/end": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Encerra a sessão de suporte */
        post: operations["postSupportSessionsByIdEnd"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/support/orgs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Busca organizações para abrir sessão (só equipe Maaxis) */
        get: operations["getSupportOrgs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/uploads/cloudinary-signature": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Assinatura de upload direto ao Cloudinary (pastas fixas maaxis/orgs e maaxis/avatars) */
        post: operations["postUploadsCloudinarySignature"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/interaction/{uid}/api/details": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Dados da tela de login: app que pediu, cor, aba inicial */
        get: operations["getInteractionByUidDetails"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/interaction/{uid}/api/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Entrar com e-mail e senha */
        post: operations["postInteractionByUidLogin"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/interaction/{uid}/api/signup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Criar conta e entrar */
        post: operations["postInteractionByUidSignup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/interaction/{uid}/api/abort": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cancelar a entrada (volta ao app com access_denied) */
        post: operations["postInteractionByUidAbort"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** @description Estado completo do usuário depois da mudança. subject = { type: user, id, version }, orgId = null. Só os campos compartilhados: senha, bloqueio e último login nunca saem do Core. */
        User: {
            /** Format: uuid */
            id: string;
            name: string;
            /** Format: email */
            email: string | null;
            emailVerified: boolean;
            phone: string | null;
            avatarUrl: string | null;
            /** @enum {unknown} */
            status: "ACTIVE" | "SUSPENDED";
            /** @enum {unknown} */
            platformRole: "NONE" | "MAAXIS_SUPPORT" | "MAAXIS_ADMIN";
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        /** @description Conta excluída (LGPD). Sem nenhum dado pessoal: o app anonimiza o que guarda dessa pessoa e marca a projeção como DELETED. É também o formato do snapshot de um usuário excluído. */
        UserDeleted: {
            /** Format: uuid */
            id: string;
            /** @constant */
            status: "DELETED";
            /** Format: date-time */
            deletedAt: string;
            version: number;
        };
        /** @description Estado completo da organização depois da mudança. subject = { type: organization, id, version }, orgId = id. */
        Organization: {
            /** Format: uuid */
            id: string;
            name: string;
            legalName: string | null;
            /** @enum {unknown} */
            documentType: "CPF" | "CNPJ" | null;
            document: string | null;
            whatsapp: string;
            email: string | null;
            description: string | null;
            address: {
                street: string | null;
                number: string | null;
                complement: string | null;
                district: string | null;
                city: string | null;
                state: string | null;
                zip: string | null;
                lat: number | null;
                lng: number | null;
            } | null;
            logoUrl: string | null;
            logoPublicId: string | null;
            brand: {
                primaryColor: string;
                secondaryColor: string;
            };
            /** @enum {unknown} */
            status: "ACTIVE" | "SUSPENDED" | "DELETED";
            supportAccessAllowed: boolean;
            apps: {
                /** @enum {unknown} */
                app: "dita" | "mostra-ai" | "profyla";
                /** @enum {unknown} */
                status: "ACTIVE" | "INACTIVE";
                /** Format: date-time */
                activatedAt: string;
            }[];
            /** @description Recebimentos (Fase 5, project.md §14). status: NOT_CONFIGURED | PENDING | ACTIVE | ERROR. Dita e MostraAi cobram no tenant axisTenantId só com status ACTIVE e o método em methods (PIX | BOLETO | CARD). Nunca leva credencial. Mudança de payments sobe a version da organização e emite este evento. */
            payments: {
                status: string;
                axisTenantId: string | null;
                methods: string[];
            };
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        /** @description Vínculo de uma pessoa com a organização (inclui REMOVED), com resumo do usuário para a projeção. */
        Membership: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orgId: string;
            /** Format: uuid */
            userId: string;
            /** @enum {unknown} */
            role: "OWNER" | "ADMIN" | "MEMBER" | "SUPPORT";
            appRoles: {
                [key: string]: string;
            };
            /** @enum {unknown} */
            status: "ACTIVE" | "REMOVED";
            /** Format: date-time */
            expiresAt: string | null;
            user: {
                /** Format: uuid */
                id: string;
                name: string;
                email: string | null;
                avatarUrl: string | null;
                /** @enum {unknown} */
                status: "ACTIVE" | "SUSPENDED" | "DELETED";
                version: number;
            };
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        /** @description Pacote de provisionamento do app: organização, membros e direito. subject = { type: app_activation, id: <orgId>:<app> }. Entregue só ao app citado. */
        AppActivation: {
            /** Format: uuid */
            orgId: string;
            /** @enum {unknown} */
            app: "dita" | "mostra-ai" | "profyla";
            /** @constant */
            status: "ACTIVE";
            /** Format: date-time */
            activatedAt: string;
            /** Format: uuid */
            activatedBy: string | null;
            organization: components["schemas"]["AppActivation"]["$defs"]["organization"];
            entitlement: components["schemas"]["AppActivation"]["$defs"]["entitlement"];
            version: number;
            members: components["schemas"]["AppActivation"]["$defs"]["membership"][];
            $defs: {
                organization: {
                    /** Format: uuid */
                    id: string;
                    name: string;
                    legalName: string | null;
                    /** @enum {unknown} */
                    documentType: "CPF" | "CNPJ" | null;
                    document: string | null;
                    whatsapp: string;
                    email: string | null;
                    description: string | null;
                    address: {
                        street: string | null;
                        number: string | null;
                        complement: string | null;
                        district: string | null;
                        city: string | null;
                        state: string | null;
                        zip: string | null;
                        lat: number | null;
                        lng: number | null;
                    } | null;
                    logoUrl: string | null;
                    logoPublicId: string | null;
                    brand: {
                        primaryColor: string;
                        secondaryColor: string;
                    };
                    /** @enum {unknown} */
                    status: "ACTIVE" | "SUSPENDED" | "DELETED";
                    supportAccessAllowed: boolean;
                    apps: {
                        /** @enum {unknown} */
                        app: "dita" | "mostra-ai" | "profyla";
                        /** @enum {unknown} */
                        status: "ACTIVE" | "INACTIVE";
                        /** Format: date-time */
                        activatedAt: string;
                    }[];
                    payments: {
                        status: string;
                        axisTenantId: string | null;
                        methods: string[];
                    };
                    /** Format: date-time */
                    createdAt: string;
                    /** Format: date-time */
                    updatedAt: string;
                    version: number;
                };
                membership: {
                    /** Format: uuid */
                    id: string;
                    /** Format: uuid */
                    orgId: string;
                    /** Format: uuid */
                    userId: string;
                    /** @enum {unknown} */
                    role: "OWNER" | "ADMIN" | "MEMBER" | "SUPPORT";
                    appRoles: {
                        [key: string]: string;
                    };
                    /** @enum {unknown} */
                    status: "ACTIVE" | "REMOVED";
                    /** Format: date-time */
                    expiresAt: string | null;
                    user: {
                        /** Format: uuid */
                        id: string;
                        name: string;
                        email: string | null;
                        avatarUrl: string | null;
                        /** @enum {unknown} */
                        status: "ACTIVE" | "SUSPENDED" | "DELETED";
                        version: number;
                    };
                    /** Format: date-time */
                    createdAt: string;
                    /** Format: date-time */
                    updatedAt: string;
                    version: number;
                };
                entitlement: {
                    /** Format: uuid */
                    orgId: string;
                    planKey: string;
                    effectivePlan: string;
                    /** Format: date-time */
                    validUntil: string | null;
                    features: {
                        "org.max_members": number;
                        "catalog.max_categories": number;
                        "catalog.max_products": number;
                        "catalog.stock": boolean;
                        /** @enum {unknown} */
                        "dita.ai_mode": "none" | "byok" | "maaxis";
                        "dita.agent": boolean;
                        "dita.max_messages_month": number;
                        "dita.max_staff": number;
                        "dita.reminders": boolean;
                        "dita.collections": boolean;
                        "dita.recurring_charges": boolean;
                        "dita.contracts": boolean;
                        "dita.payments": boolean;
                        "payments.links": boolean;
                        "mostra-ai.max_locations": number;
                        "mostra-ai.max_tables": number;
                        "mostra-ai.comanda": boolean;
                        "mostra-ai.appointments": boolean;
                        "mostra-ai.payments": boolean;
                        "profyla.max_open_processes": number;
                        "profyla.talent_pool": boolean;
                        "profyla.export": boolean;
                        "support.maaxis_access": boolean;
                        "support.priority": boolean;
                    };
                    /** Format: date-time */
                    updatedAt: string;
                    version: number;
                };
            };
        };
        /** @description Direito efetivo COMPLETO da organização (todas as chaves). subject = { type: entitlement, id: orgId, version }. Entregue aos apps ativos na organização. */
        Entitlement: {
            /** Format: uuid */
            orgId: string;
            planKey: string;
            effectivePlan: string;
            /** Format: date-time */
            validUntil: string | null;
            features: {
                "org.max_members": number;
                "catalog.max_categories": number;
                "catalog.max_products": number;
                "catalog.stock": boolean;
                /** @enum {unknown} */
                "dita.ai_mode": "none" | "byok" | "maaxis";
                "dita.agent": boolean;
                "dita.max_messages_month": number;
                "dita.max_staff": number;
                "dita.reminders": boolean;
                "dita.collections": boolean;
                "dita.recurring_charges": boolean;
                "dita.contracts": boolean;
                "dita.payments": boolean;
                "payments.links": boolean;
                "mostra-ai.max_locations": number;
                "mostra-ai.max_tables": number;
                "mostra-ai.comanda": boolean;
                "mostra-ai.appointments": boolean;
                "mostra-ai.payments": boolean;
                "profyla.max_open_processes": number;
                "profyla.talent_pool": boolean;
                "profyla.export": boolean;
                "support.maaxis_access": boolean;
                "support.priority": boolean;
            };
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        /** @description Categoria do catálogo compartilhado, estado COMPLETO. subject = { type: catalog.category, id, version }. Entregue a dita e mostra-ai ativos na organização (inclusive ao app que causou a mudança). Não existe evento de exclusão: status ARCHIVED tira a categoria das vitrines. */
        CatalogCategory: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orgId: string;
            name: string;
            sortOrder: number;
            /** @enum {unknown} */
            status: "ACTIVE" | "PAUSED" | "ARCHIVED";
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        /** @description Produto ou serviço do catálogo compartilhado, estado COMPLETO (inclui trackStock e stockQuantity). subject = { type: catalog.product, id, version }. Todo movimento de estoque também gera este evento. stockQuantity é texto decimal com 3 casas (pode ser negativo). soldOutUntil é uma data AAAA-MM-DD. Entregue a dita e mostra-ai ativos na organização (inclusive ao app que causou a mudança); aplique só se a versão for maior que a guardada. */
        CatalogProduct: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orgId: string;
            categoryId: string | null;
            /** @enum {unknown} */
            kind: "PRODUCT" | "SERVICE";
            name: string;
            description: string | null;
            details: string | null;
            /** @enum {unknown} */
            priceMode: "FIXED" | "FROM" | "QUOTE";
            priceCents: number | null;
            unit: string;
            imageUrl: string | null;
            imagePublicId: string | null;
            /** @enum {unknown} */
            status: "ACTIVE" | "PAUSED" | "ARCHIVED";
            /** Format: date */
            soldOutUntil: string | null;
            durationMinutes: number | null;
            isSchedulable: boolean;
            trackStock: boolean;
            stockQuantity: string;
            sortOrder: number;
            externalRef: string | null;
            /** @enum {unknown} */
            createdVia: "dita" | "mostra-ai" | "core" | "import";
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        PaymentLink: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orgId: string;
            url: string;
            description: string;
            amountCents: number;
            methods: ("PIX" | "BOLETO")[];
            /** @enum {string} */
            status: "ACTIVE" | "PAID" | "EXPIRED" | "CANCELED" | "REFUNDED";
            /** Format: date-time */
            expiresAt: string;
            paidAt: string | null;
            refundPending: boolean;
            /** @enum {string} */
            createdVia: "portal" | "dita";
            /** Format: uuid */
            createdBy: string;
            /** Format: date-time */
            createdAt: string;
            version: number;
        };
        SupportSession: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            orgId: string;
            staff: {
                /** Format: uuid */
                id: string;
                name: string;
            };
            reason: string;
            /** Format: date-time */
            startedAt: string;
            /** Format: date-time */
            expiresAt: string;
            endedAt: string | null;
            endedBy: string | null;
            /** @enum {string} */
            status: "OPEN" | "ENDED" | "EXPIRED";
        };
        Problem: {
            type: string;
            title: string;
            status: number;
            /** @enum {string} */
            code: "VALIDATION_ERROR" | "UNAUTHENTICATED" | "INVALID_CREDENTIALS" | "FORBIDDEN" | "PLAN_LIMIT" | "NOT_FOUND" | "VERSION_CONFLICT" | "EMAIL_TAKEN" | "ORG_DOCUMENT_TAKEN" | "NOT_A_MEMBER" | "EMAIL_NOT_VERIFIED" | "ALREADY_MEMBER" | "LAST_OWNER" | "OWNER_MUST_TRANSFER" | "APP_NOT_ACTIVE" | "IDEMPOTENCY_CONFLICT" | "STOCK_NOT_TRACKED" | "PAYMENTS_NOT_ACTIVE" | "PAYMENTS_IN_PROGRESS" | "INVALID_STATE" | "ORG_SUSPENDED" | "INVALID_TOKEN" | "INTERACTION_EXPIRED" | "RATE_LIMITED" | "SERVICE_UNAVAILABLE" | "INTERNAL";
            detail: string;
            requestId: string;
            errors?: {
                path: string;
                message: string;
            }[];
            retryAfterSeconds?: number;
        } & {
            [key: string]: unknown;
        };
    };
    responses: never;
    parameters: {
        /** @description Versão que o cliente leu (`"7"`). Diferente da atual → 412 VERSION_CONFLICT. */
        IfMatch: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "ok";
                    };
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postAccountForgotPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    email: string;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": Record<string, never>;
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postAccountResetPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    token: string;
                    password: string;
                };
            };
        };
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: INVALID_TOKEN */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postAccountVerifyEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    token: string;
                };
            };
        };
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: INVALID_TOKEN */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: EMAIL_TAKEN */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getLegalActive: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            kind: "ACCOUNT_TERMS" | "PRIVACY" | "ORG_TERMS";
                            version: string;
                            title: string;
                            url: string;
                        }[];
                    };
                };
            };
        };
    };
    getInvitationsByToken: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        organization: {
                            name: string;
                            logoUrl: string | null;
                        };
                        /** @enum {string} */
                        role: "ADMIN" | "MEMBER";
                        invitedBy: string;
                        emailHint: string | null;
                        phoneHint: string | null;
                        /** Format: date-time */
                        expiresAt: string;
                    };
                };
            };
            /** @description Erro. Códigos: INVALID_TOKEN */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["User"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    patchMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name?: string;
                    phone?: string | null;
                    avatarUrl?: string | null;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["User"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postMePassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    currentPassword: string;
                    newPassword: string;
                };
            };
        };
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: INVALID_CREDENTIALS, UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postMeEmail: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    newEmail: string;
                    password?: string;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": Record<string, never>;
                };
            };
            /** @description Erro. Códigos: INVALID_CREDENTIALS, UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: EMAIL_NOT_VERIFIED */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: EMAIL_TAKEN */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMeSessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            id: string;
                            clientId: string;
                            app: string;
                            /** Format: date-time */
                            createdAt: string;
                            /** Format: date-time */
                            lastUsedAt: string;
                            expiresAt: string | null;
                            current: boolean;
                        }[];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteMeSessionsById: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMeOrgs: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            organization: components["schemas"]["Organization"];
                            membership: components["schemas"]["Membership"];
                            entitlement: components["schemas"]["Entitlement"] | null;
                            orgTermsAccepted: boolean;
                        }[];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getMeExport: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date-time */
                        generatedAt: string;
                        account: components["schemas"]["User"] & ({
                            /** Format: date-time */
                            createdAt: string;
                            lastLoginAt: string | null;
                            passwordChangedAt: string | null;
                        } & {
                            [key: string]: unknown;
                        });
                        organizations: {
                            /** Format: uuid */
                            id: string;
                            name: string;
                            status: string;
                            role: string;
                            appRoles: {
                                [key: string]: string;
                            };
                            /** Format: date-time */
                            joinedAt: string;
                        }[];
                        consents: {
                            document: string;
                            version: string;
                            title: string;
                            orgId: string | null;
                            /** Format: date-time */
                            acceptedAt: string;
                        }[];
                        sessions: {
                            id: string;
                            clientId: string;
                            app: string;
                            /** Format: date-time */
                            createdAt: string;
                            /** Format: date-time */
                            lastUsedAt: string;
                            expiresAt: string | null;
                            current: boolean;
                        }[];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postMeDelete: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    password?: string;
                };
            };
        };
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: INVALID_CREDENTIALS, UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: OWNER_MUST_TRANSFER */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgs: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                    legalName?: string;
                    /** @enum {string} */
                    documentType?: "CPF" | "CNPJ";
                    document?: string;
                    whatsapp: string;
                    email?: string;
                    description?: string;
                    address?: {
                        street?: string;
                        number?: string;
                        complement?: string;
                        district?: string;
                        city?: string;
                        state?: string;
                        zip?: string;
                        lat?: number;
                        lng?: number;
                    };
                    logoUrl?: string;
                    logoPublicId?: string;
                    brand?: {
                        primaryColor?: string;
                        secondaryColor?: string;
                    };
                    /** @default [] */
                    activateApps?: ("dita" | "mostra-ai" | "profyla")[];
                    /** @constant */
                    acceptOrgTerms: true;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        organization: components["schemas"]["Organization"];
                        membership: components["schemas"]["Membership"];
                        entitlement: components["schemas"]["Entitlement"];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_DOCUMENT_TAKEN */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsById: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Organization"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    patchOrgsById: {
        parameters: {
            query?: never;
            header?: {
                /** @description Versão que o cliente leu (`"7"`). Diferente da atual → 412 VERSION_CONFLICT. */
                "If-Match"?: components["parameters"]["IfMatch"];
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name?: string;
                    legalName?: string | null;
                    /** @enum {string} */
                    documentType?: "CPF" | "CNPJ";
                    document?: string;
                    whatsapp?: string;
                    email?: string | null;
                    description?: string | null;
                    address?: {
                        street?: string;
                        number?: string;
                        complement?: string;
                        district?: string;
                        city?: string;
                        state?: string;
                        zip?: string;
                        lat?: number;
                        lng?: number;
                    } | null;
                    logoUrl?: string | null;
                    logoPublicId?: string | null;
                    brand?: {
                        primaryColor?: string;
                        secondaryColor?: string;
                    };
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Organization"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_DOCUMENT_TAKEN */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VERSION_CONFLICT */
            412: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdDelete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    password?: string;
                    confirmName: string;
                };
            };
        };
        responses: {
            /** @description Sucesso, sem conteúdo */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Erro. Códigos: INVALID_CREDENTIALS, UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdTerms: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        accepted: "true";
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdEntitlement: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Entitlement"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdAppsByAppActivate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                app: "dita" | "mostra-ai" | "profyla";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppActivation"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdAppsByAppDeactivate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                app: "dita" | "mostra-ai" | "profyla";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppActivation"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdMembers: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["Membership"][];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteOrgsByIdMembersByUserId: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Membership"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: LAST_OWNER */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    patchOrgsByIdMembersByUserId: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    role?: "OWNER" | "ADMIN" | "MEMBER";
                    appRoles?: {
                        [key: string]: string;
                    };
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Membership"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: LAST_OWNER */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdInvitations: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            email: string | null;
                            phone: string | null;
                            /** @enum {string} */
                            role: "ADMIN" | "MEMBER";
                            appRoles: {
                                [key: string]: string;
                            };
                            /** @enum {string} */
                            status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
                            /** Format: date-time */
                            expiresAt: string;
                            /** Format: date-time */
                            createdAt: string;
                            /** Format: uuid */
                            invitedBy: string;
                        }[];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdInvitations: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    email?: string;
                    phone?: string;
                    /** @enum {string} */
                    role: "ADMIN" | "MEMBER";
                    /** @default {} */
                    appRoles?: {
                        [key: string]: string;
                    };
                };
            };
        };
        responses: {
            /** @description Sucesso */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** @enum {string} */
                        status: "PENDING";
                        /** Format: date-time */
                        expiresAt: string;
                        inviteUrl: string;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ALREADY_MEMBER */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteOrgsByIdInvitationsByInvId: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                invId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        email: string | null;
                        phone: string | null;
                        /** @enum {string} */
                        role: "ADMIN" | "MEMBER";
                        appRoles: {
                            [key: string]: string;
                        };
                        /** @enum {string} */
                        status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
                        /** Format: date-time */
                        expiresAt: string;
                        /** Format: date-time */
                        createdAt: string;
                        /** Format: uuid */
                        invitedBy: string;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postInvitationsByTokenAccept: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        orgId: string;
                        membership: components["schemas"]["Membership"];
                    };
                };
            };
            /** @description Erro. Códigos: INVALID_TOKEN */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: EMAIL_NOT_VERIFIED, FORBIDDEN, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdPayments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "NOT_CONFIGURED" | "PENDING" | "ACTIVE" | "ERROR";
                        provider: "MERCADO_PAGO" | null;
                        methods: ("PIX" | "BOLETO" | "CARD")[];
                        axisTenantId: string | null;
                        lastError: string | null;
                        lastValidatedAt: string | null;
                        pending: ("ORGANIZATION_DOCUMENT" | "ENTITLEMENT")[];
                        canConnect: boolean;
                        webhook: {
                            url: string | null;
                            instructions: string | null;
                        } | null;
                        version: number;
                        updatedAt: string | null;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    putOrgsByIdPayments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @constant */
                    provider?: "MERCADO_PAGO";
                    accessToken: string;
                    publicKey: string;
                    webhookSecret?: string;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "NOT_CONFIGURED" | "PENDING" | "ACTIVE" | "ERROR";
                        provider: "MERCADO_PAGO" | null;
                        methods: ("PIX" | "BOLETO" | "CARD")[];
                        axisTenantId: string | null;
                        lastError: string | null;
                        lastValidatedAt: string | null;
                        pending: ("ORGANIZATION_DOCUMENT" | "ENTITLEMENT")[];
                        canConnect: boolean;
                        webhook: {
                            url: string | null;
                            instructions: string | null;
                        } | null;
                        version: number;
                        updatedAt: string | null;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: PAYMENTS_IN_PROGRESS */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    deleteOrgsByIdPayments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "NOT_CONFIGURED" | "PENDING" | "ACTIVE" | "ERROR";
                        provider: "MERCADO_PAGO" | null;
                        methods: ("PIX" | "BOLETO" | "CARD")[];
                        axisTenantId: string | null;
                        lastError: string | null;
                        lastValidatedAt: string | null;
                        pending: ("ORGANIZATION_DOCUMENT" | "ENTITLEMENT")[];
                        canConnect: boolean;
                        webhook: {
                            url: string | null;
                            instructions: string | null;
                        } | null;
                        version: number;
                        updatedAt: string | null;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdPaymentsTransactions: {
        parameters: {
            query?: {
                origin?: "dita" | "mostra-ai" | "link" | "other";
                status?: string;
                from?: string;
                to?: string;
                cursor?: string;
                limit?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** @enum {string} */
                            origin: "dita" | "mostra-ai" | "link" | "other";
                            linkId: string | null;
                            method: string;
                            status: string;
                            amountCents: number;
                            refundedAmountCents: number;
                            description: string | null;
                            /** Format: date-time */
                            createdAt: string;
                            paidAt: string | null;
                        }[];
                        next: string | null;
                        totals: {
                            receivedCents: number;
                            pendingCents: number;
                            refundedCents: number;
                            complete: boolean;
                            count: number;
                        } | null;
                        period: {
                            /** Format: date-time */
                            from: string;
                            /** Format: date-time */
                            to: string;
                        };
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdPaymentLinks: {
        parameters: {
            query?: {
                status?: "ACTIVE" | "PAID" | "EXPIRED" | "CANCELED" | "REFUNDED";
                cursor?: string;
                limit?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["PaymentLink"][];
                        next: string | null;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdPaymentLinks: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    description: string;
                    amountCents: number;
                    methods?: ("PIX" | "BOLETO")[];
                    expiresInDays?: number;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentLink"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: PAYMENTS_NOT_ACTIVE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdPaymentLinksByLinkId: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                linkId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentLink"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdPaymentLinksByLinkIdCancel: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                linkId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentLink"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INVALID_STATE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postOrgsByIdPaymentLinksByLinkIdRefund: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                linkId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentLink"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, NOT_A_MEMBER */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INVALID_STATE, PAYMENTS_NOT_ACTIVE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getPublicPaymentLinksByToken: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        org: {
                            name: string;
                            logoUrl: string | null;
                        };
                        description: string;
                        amountCents: number;
                        methods: ("PIX" | "BOLETO")[];
                        /** @enum {string} */
                        status: "ACTIVE" | "PAID" | "EXPIRED" | "CANCELED" | "REFUNDED";
                        /** Format: date-time */
                        expiresAt: string;
                        pending?: {
                            /** @enum {string} */
                            method: "PIX" | "BOLETO";
                            expiresAt: string | null;
                            pix?: {
                                qrCode: string;
                                qrCodeImageBase64?: string;
                            };
                            boleto?: {
                                digitableLine?: string;
                                barcode?: string;
                                pdfUrl?: string;
                                dueDate?: string;
                            };
                        };
                    };
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postPublicPaymentLinksByTokenPay: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    method: "PIX" | "BOLETO";
                    payer: {
                        name: string;
                        document?: {
                            /** @enum {string} */
                            type: "CPF" | "CNPJ";
                            number: string;
                        };
                        /** Format: email */
                        email?: string;
                        phone?: string;
                        address?: {
                            street: string;
                            number: string;
                            complement?: string;
                            neighborhood: string;
                            city: string;
                            state: string;
                            zipCode: string;
                        };
                    };
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        status: "PENDING" | "PROCESSING";
                        pending: {
                            /** @enum {string} */
                            method: "PIX" | "BOLETO";
                            expiresAt: string | null;
                            pix?: {
                                qrCode: string;
                                qrCodeImageBase64?: string;
                            };
                            boleto?: {
                                digitableLine?: string;
                                barcode?: string;
                                pdfUrl?: string;
                                dueDate?: string;
                            };
                        } | null;
                    };
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INVALID_STATE, PAYMENTS_IN_PROGRESS, PAYMENTS_NOT_ACTIVE */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postWebhooksAxisPay: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @enum {string} */
                        received: "true";
                        /** @enum {string} */
                        duplicate?: "true";
                        /** @enum {string} */
                        outcome?: "APPLIED" | "IGNORED" | "NOOP";
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: PAYMENTS_IN_PROGRESS */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    patchOrgsByIdSupportAccess: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    allowed: boolean;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Organization"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getOrgsByIdSupportSessions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["SupportSession"][];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postSupportSessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    orgId: string;
                    reason: string;
                    /** @default 4 */
                    hours?: number;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupportSession"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN, PLAN_LIMIT */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: ORG_SUSPENDED */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postSupportSessionsByIdEnd: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupportSession"];
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: NOT_FOUND */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getSupportOrgs: {
        parameters: {
            query: {
                q: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            name: string;
                            status: string;
                            apps: string[];
                            owner: {
                                name: string;
                                email: string | null;
                            } | null;
                            supportAccessAllowed: boolean;
                        }[];
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postUploadsCloudinarySignature: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    target: "org-logo" | "avatar";
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        cloudName: string;
                        apiKey: string;
                        timestamp: number;
                        /** @enum {string} */
                        folder: "maaxis/orgs" | "maaxis/avatars";
                        signature: string;
                        uploadUrl: string;
                    };
                };
            };
            /** @description Erro. Códigos: UNAUTHENTICATED */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    getInteractionByUidDetails: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                uid: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        client: {
                            id: string;
                            displayName: string;
                            logoUrl: string | null;
                            brandColor: string;
                        };
                        /** @enum {string} */
                        prompt: "login";
                        /** @enum {string} */
                        screenHint: "login" | "signup";
                        loginHint: string | null;
                        uiLocales: string | null;
                    };
                };
            };
            /** @description Erro. Códigos: INTERACTION_EXPIRED */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postInteractionByUidLogin: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                uid: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    email: string;
                    password: string;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        redirectTo: string;
                    };
                };
            };
            /** @description Erro. Códigos: INVALID_CREDENTIALS */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INTERACTION_EXPIRED */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postInteractionByUidSignup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                uid: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                    email: string;
                    password: string;
                    phone?: string | null;
                    /** @constant */
                    acceptTerms: true;
                };
            };
        };
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        redirectTo: string;
                    };
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: EMAIL_TAKEN */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INTERACTION_EXPIRED */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: VALIDATION_ERROR */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: RATE_LIMITED */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: SERVICE_UNAVAILABLE */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
    postInteractionByUidAbort: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                uid: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sucesso */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        redirectTo: string;
                    };
                };
            };
            /** @description Erro. Códigos: FORBIDDEN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
            /** @description Erro. Códigos: INTERACTION_EXPIRED */
            410: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["Problem"];
                };
            };
        };
    };
}
