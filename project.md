# maaxis-core-web: telas de login e portal "Minha conta Maaxis"

> **Status:** especificação v1.1 · **Data:** 25/11/2026 · **Revisada:** 07/12/2026 (alinhada ao Core implementado,
> M0–M5; marcos W0–W3 no §10) · **Começa quando:** já (o Core está pronto)
>
> Front-end do Maaxis Core, servido em `https://conta.ma-axis.com.br`. Leia antes, nesta ordem:
> 1. `../maaxis-core-server/docs/API-INTERACAO.md` (telas de login: rotas, erros, desenvolvimento local §6);
> 2. `../maaxis-core-server/project.md` §7 (identidade), §8 (organizações), §10 (planos), §11 (suporte),
>    §15.3 (API do portal) e **§15.4 (decisões de implementação do M5: o comportamento real das rotas)**;
> 3. `../maaxis-core-server/docs/CONTRATO-INTEGRACAO.md` §2.3 (cliente OIDC web);
> 4. `../maaxis-core-server/docs/openapi-public.yaml`: **fonte da verdade** de cada corpo, resposta e erro.
>    Se este documento e o YAML divergirem, vale o YAML (e avise o dono).
>
> É a **primeira tela que o comerciante leigo vê** em qualquer app da Maaxis. Prioridade absoluta:
> simplicidade, letras grandes, linguagem do dia a dia, nada de termo técnico ("token", "OIDC", "organização"
> não aparecem na tela: usar "conta", "empresa", "negócio").

---

## 1. Papel do repositório

1. **Telas de interação do login** (`/interaction/:uid`): entrar, criar conta, abortar. Mostram a marca do app
   que pediu o login ("Entrar no **Dita** com sua conta Maaxis").
2. **Telas de conta fora do login:** esqueci a senha, redefinir senha, verificar e-mail, convite.
3. **Portal** (logado): perfil, segurança, empresas, membros, aplicativos, plano, suporte, privacidade.
4. **Área da equipe Maaxis** (logado com papel de plataforma): abrir sessão de suporte.

Não tem backend próprio: fala só com o Core (`/interaction/:uid/api/*`, `/api/v1/*`, `/oidc/*`), no mesmo domínio
em produção. **Este repositório não altera o Core.** Se faltar algo no Core, pare e avise o dono.

## 2. Stack

Igual ao `painel-controle-web` (copiar a fundação de lá: Vite, Panda CSS, `src/design-system`, ESLint, Vitest):
React 19 · Vite 8 · TypeScript strict · Panda CSS (tema próprio "Maaxis", escuro por padrão, com modo claro) ·
React Router · TanStack Query 5 · React Hook Form + Zod · `oidc-client-ts` (o portal é o cliente OIDC
`maaxis-conta`) · lucide-react · Vitest + Testing Library · Playwright (E2E contra um Core local).

**Tipos da API gerados, não escritos à mão** (diferença em relação ao painel, que tem `types.ts` manual):
`openapi-typescript` gera `src/api/schema.d.ts` a partir de `../maaxis-core-server/docs/openapi-public.yaml`
(`npm run api:types`; o arquivo gerado vai para o git) e `openapi-fetch` faz as chamadas tipadas. `npm run api:check`
regera num diretório temporário e falha se divergir do versionado (pula com aviso se o repositório irmão não existir).
Um único `src/api/client.ts` cuida de: token do portal no `Authorization`, `401` → renova uma vez → login,
erro `application/problem+json` → `ApiError { status, code, message, errors[] }`.

Tokens visuais: os mesmos do site `ma-hub` (`src/styles/tokens.css`: fundo `#070914`, superfícies `#10152a`,
texto `#eef1ff`, destaque `#8f94ff` → `#38bdf8`, fontes Space Grotesk nos títulos e Inter no texto). Nas
telas de login o destaque usa a `brandColor` do app que pediu o login (vem de `GET …/api/details`).

## 3. Rotas

| Rota | Login? | Tela |
|---|---|---|
| `/interaction/:uid` | não | Entrar / Criar conta (abas) |
| `/esqueci-senha` | não | pede o e-mail; resposta sempre "Se existir uma conta com esse e-mail, mandamos um link" |
| `/redefinir-senha?token=` | não | nova senha + confirmar |
| `/verificar-email?token=` | não | confirma e mostra "E-mail confirmado" com botão para o portal (serve também para a troca de e-mail, §5.9) |
| `/convite/:token` | não → pede login | mostra "*Pastelaria do Zé* convidou você para …" e "Aceitar" |
| `/auth/callback` | — | retorno do OIDC do portal |
| `/` | sim | Início: meus aplicativos e minhas empresas |
| `/perfil` | sim | nome, foto, telefone (WhatsApp), e-mail (troca com verificação, §5.9) |
| `/seguranca` | sim | trocar senha (§5.10), aparelhos conectados com "Sair deste aparelho" |
| `/empresas/nova` | sim | cadastrar negócio (+ Termos da empresa, §5.11) |
| `/empresas/:id` | sim | dados da empresa (nome, WhatsApp, documento, endereço, logo, cores) |
| `/empresas/:id/equipe` | sim, dono/administrador | membros, papéis, acesso por app, convites |
| `/empresas/:id/aplicativos` | sim | ativar/desativar Dita, MostraAi, Profyla (ação só dono/administrador); links para abrir cada um |
| `/empresas/:id/plano` | sim | plano atual, validade, o que está liberado, como contratar o Suporte Axis |
| `/empresas/:id/suporte` | sim, dono/administrador | permitir acesso da equipe Maaxis; histórico de sessões |
| `/empresas/:id/recebimentos` | sim, dono/administrador/suporte | **implementado (F5)** conectar Mercado Pago, transações, links de pagamento |
| `/pagar/:token` | não | **implementado (F5)** página pública do link de pagamento (fora do layout do portal, `noindex`) |
| `/privacidade` | sim | baixar meus dados, excluir conta, excluir empresa |
| `/equipe-maaxis` | sim + papel de plataforma | buscar empresa e abrir/encerrar sessão de suporte |

Rotas desconhecidas → página 404 simples com "Voltar".

### 3.1 Papéis e o que cada um vê

O papel vem de `GET /api/v1/me/orgs` (`membership.role`): `OWNER` ("Dono"), `ADMIN` ("Administrador"),
`SUPPORT` (equipe Maaxis em sessão de suporte), `MEMBER` ("Equipe"). O Core confere tudo de novo; a tela só evita
mostrar o que vai dar erro.

| Tela | `OWNER` | `ADMIN`/`SUPPORT` | `MEMBER` |
|---|---|---|---|
| Empresa | edita | edita | só leitura; o documento vem `null`: mostrar "Só o dono e os administradores veem o CPF/CNPJ" |
| Equipe | tudo | tudo, menos mexer em dono | item some do menu (o Core devolve `403 FORBIDDEN` na lista) |
| Aplicativos | ativa/desativa | ativa/desativa | vê e abre os apps, sem botões de ativar |
| Plano | vê | vê | vê |
| Suporte | tudo | tudo | item some do menu |
| Excluir empresa | sim | não | não |

## 4. Telas de login (detalhe)

### 4.1 `/interaction/:uid`

- Ao abrir: `GET /interaction/:uid/api/details` → nome, logo e cor do app e `screenHint`; com `signup`, a
  tela já abre na aba **Criar conta** (é o botão "Criar conta grátis" dos apps, exigido pela Google Play). Erro (`uid` expirado) → mensagem
  "Este link de entrada expirou. Volte ao aplicativo e toque em Entrar de novo." (sem botão para lugar
  nenhum: a pessoa precisa voltar ao app).
- Cabeçalho: logo do app + "Entrar no {app} com sua conta Maaxis" + uma linha: "A mesma conta serve para o
  Dita, o MostraAi, o Profyla e o Rasttro."
- **Aba Entrar:** e-mail, senha (com "mostrar"), botão grande "Entrar", link "Esqueci minha senha" (abre
  `/esqueci-senha` em nova aba para não perder a interação), (Fase 1.5) "Entrar com Google".
- **Aba Criar conta:** nome, e-mail, WhatsApp (máscara `(62) 99999-9999`, opcional mas destacado: "para a
  equipe Maaxis falar com você"), senha (mínimo 8, medidor simples), checkbox obrigatório "Li e aceito os
  Termos de Uso e a Política de Privacidade" (links para `GET /api/v1/legal/active`).
- Envio → `POST …/api/login` ou `…/api/signup` → `{ redirectTo }` → `window.location.assign(redirectTo)`.
- Erros com texto humano: `INVALID_CREDENTIALS` → "E-mail ou senha não conferem."; `RATE_LIMITED` → "Muitas
  tentativas. Espere 15 minutos ou redefina a senha."; `EMAIL_TAKEN` no cadastro → "Já existe uma conta com
  esse e-mail. Quer entrar?" (troca para a aba Entrar com o e-mail preenchido); `VALIDATION_ERROR` → mensagem
  embaixo de cada campo (`errors[].path`); `SERVICE_UNAVAILABLE` → "O cadastro está indisponível agora. Tente mais tarde.";
  `INTERACTION_EXPIRED` → a mesma mensagem de link expirado.
- Link discreto "Cancelar" → `POST …/api/abort`.
- Acessível: foco no primeiro campo, `autocomplete` correto (`email`, `current-password`,
  `new-password`, `tel`), botões com 48 px de altura, contraste AA, funciona em 360 px de largura.

### 4.2 Convite

`GET /api/v1/invitations/:token` (público) → empresa, quem convidou, papel e apps. Sem login: botão "Entrar
para aceitar" guarda o token no `sessionStorage` e faz login do portal; na volta, aceita
(`POST /api/v1/invitations/:token/accept`) e mostra "Pronto! Você já pode abrir: [Dita] [MostraAi]" com os
links dos apps liberados. Erros do aceite:
- `FORBIDDEN` (convite para outro e-mail) → "Este convite foi enviado para outro e-mail. Entre com o e-mail que recebeu
  o convite." + botão "Sair e entrar com outra conta".
- `EMAIL_NOT_VERIFIED` → "Confirme o seu e-mail para aceitar. Mandamos o link quando você criou a conta." (ver §5.9,
  reenvio). Convites por WhatsApp não exigem e-mail confirmado.
- Convite inexistente, usado ou vencido → "Este convite não vale mais. Peça um novo para quem convidou você."

### 4.3 Esqueci a senha, redefinir e verificar e-mail

`POST /api/v1/account/forgot-password` (resposta sempre igual), `POST /api/v1/account/reset-password`,
`POST /api/v1/account/verify-email`. `INVALID_TOKEN` → "Este link expirou ou já foi usado." com o caminho certo
(pedir outro link de senha; no e-mail, entrar no portal e pedir o reenvio, §5.9).

## 5. Portal (detalhe)

### 5.1 Início (`/`)

- Cartões dos 4 aplicativos com ícone (os mesmos do ma-hub), frase curta e botões "Abrir no navegador" e
  "Baixar no Google Play" (de `VITE_APP_LINKS`). Cartão do app que a empresa ainda não ativou mostra
  "Ativar grátis".
- Lista "Minhas empresas" com papel ("Dono", "Administrador", "Equipe") e selo do plano ("Gratuito" ou
  "Suporte Axis").
- Sem empresa: chamada "Cadastre o seu negócio" (Rasttro e o app Cliente do MostraAi não precisam disso, e o
  texto deixa claro: "Você só precisa disso se tem um negócio").
- Faixa "Confirme o seu e-mail" quando `GET /api/v1/me` traz `emailVerified: false` (§5.9).
- Cartão "Aceite os Termos de Uso da empresa" para cada empresa em que a pessoa é dona e `orgTermsAccepted = false`
  (§5.11).

### 5.2 Empresa

- Formulário com os campos do Core §8.1; documento com validação de dígitos (CPF/CNPJ) no navegador; CEP
  preenche endereço pelo ViaCEP (opcional, sem chave).
- Logo: upload direto ao Cloudinary com assinatura do Core (`POST /api/v1/uploads/cloudinary-signature`,
  `target: "org-logo"`), recorte quadrado. `503` → "O envio de imagens está indisponível agora."
- Cores da marca com seletor + prévia ("assim fica seu cardápio no MostraAi").
- Edição com `If-Match` da versão carregada; `412` → "Alguém mudou esses dados agora há pouco. Recarregamos
  para você." e recarrega.
- `MEMBER`: só leitura (§3.1).

### 5.3 Equipe

- Tabela: nome, e-mail, papel ("Dono", "Administrador", "Equipe"), acessos por app (chips: "Dita:
  atendente", "MostraAi: garçom", "Profyla: recrutador"), ações.
- "Convidar pessoa": e-mail **ou** WhatsApp; papel; marcar apps. Convite só por WhatsApp → mostra o botão
  "Enviar pelo WhatsApp" com o `inviteUrl`.
- `PLAN_LIMIT` (`org.max_members`) → cartão padrão do Suporte Axis (§5.5).
- Só dono e administrador (§3.1).

### 5.4 Aplicativos

Ativar/desativar com confirmação. Desativar explica: "Os dados ficam guardados. Você pode ativar de novo
quando quiser."

### 5.5 Plano

- Plano atual e validade.
- Tabela simples "Gratuito × Suporte Axis" gerada a partir de `features` (rótulos em português num mapa
  `featureLabels.ts`; chave sem rótulo não aparece).
- Bloco "O que é o Suporte Axis": texto do dono em `src/content/suporte-axis.ts` (marcado [DONO], com um texto
  provisório curto) + botão "Quero o Suporte Axis" →
  `https://wa.me/{VITE_SUPPORT_WHATSAPP}?text=Olá! Quero contratar o Suporte Axis para a empresa {nome}.`
- Mesmo componente `PlanLimitCard` usado em qualquer `PLAN_LIMIT` no portal.

### 5.5.1 Recebimentos (Fase 5, `../maaxis-core-server/project.md` §14) — **IMPLEMENTADO (08/12/2026)**

Só `OWNER`/`ADMIN`/`SUPPORT` (para `MEMBER` o item some do menu). Linguagem: "receber dos seus clientes",
nunca "gateway", "tenant" ou "conexão".

- **Sem conexão:** explicação curta ("O dinheiro cai direto na sua conta do Mercado Pago; a M.A. Axis não toca
  nele"), botão "Conectar Mercado Pago" e o passo a passo para achar as credenciais (o caso comum é o Suporte Axis
  fazer por ela: botão "Peça ajuda pelo WhatsApp"). Sem documento da empresa → leva para `/empresas/:id` antes.
- **Transações** (`GET …/payments/transactions`): totais do período (recebido, aguardando, devolvido) e a lista
  com data, origem ("Dita", "MostraAi", "Link"), forma (Pix, boleto, cartão), valor e situação em palavras
  ("Pago", "Aguardando pagamento", "Devolvido", "Não aprovado"). Filtros: período (padrão 30 dias, máx. 90),
  origem e situação. Vazio: "Nenhum pagamento por aqui ainda".
- **Links de pagamento:** "Criar link" (descrição, valor, formas aceitas, validade) → mostra o link com
  "Copiar" e "Enviar pelo WhatsApp" (`https://wa.me/?text=`). Lista com situação; ações "Cancelar" (antes de
  pagar) e "Devolver o dinheiro" (pago; só dono e administrador, com confirmação). Sem `payments.links` →
  `PlanLimitCard`.

### 5.5.2 Página de pagamento (`/pagar/:token`, pública; Fase 5) — **IMPLEMENTADO (08/12/2026)**

- Logo e nome da empresa, descrição, valor e validade; escolha da forma (Pix ou boleto na v1); só os dados que o
  pagamento exige, com os erros de campo devolvidos pelo Core.
- Pix: QR Code, "Copiar código" e contagem até expirar; a página consulta a situação a cada 5 s enquanto aberta e
  mostra "Pagamento recebido" sozinha. Boleto: linha digitável com "Copiar" e botão do PDF.
- Link pago, vencido ou cancelado → mensagem clara, sem formulário. Sem login, sem rastreadores, `noindex`.

#### Implementação da F5 e desvios do texto acima

Código em `src/features/payments/` (portal) e `src/features/payments/public/` (página pública; `src/layout/PayLayout.tsx`). Contrato: `docs/openapi-public.yaml`
(tipos regerados em `schema.d.ts`); regras: Core `project.md` §14.8. Desvios e decisões:
- **Papéis:** `OWNER`/`ADMIN`/`SUPPORT` veem o item e a tela; `MEMBER` não vê o item e, pela URL, lê "Você não tem acesso a esta área" (sem chamar o Core). Só `OWNER`/`ADMIN` devolvem dinheiro (o suporte não).
- **Menu:** sem `dita.payments`/`mostra-ai.payments`/`payments.links` no plano e sem conexão antiga, o item aparece com o selo "Suporte Axis" e a tela explica pelo `PlanLimitCard` (WhatsApp). Selo novo em `NavTabs` (`badge`).
- **Conexão:** formulário com campos `type=password`/`autocomplete=off`, chaves só na memória do formulário (limpo no envio), sem storage nem log; 422 em `organization.document` leva a `/empresas/:id`; `PLAN_LIMIT` mostra o aviso. O campo da assinatura secreta (`webhookSecret`) só aparece quando o Core manda `webhook` no estado. Estado `PENDING` confere sozinho a cada 10 s (o Core fecha em até 2 min).
- **Transações:** "Situação" é um grupo (Pagas, Aguardando, Devolvidas, Não aprovadas) que vira vários `status` na consulta; período padrão 30 dias, validado no formulário (máx. 90 dias, não no futuro, horário de Brasília). Nunca mostra quem pagou. `complete: false` → "Totais parciais".
- **Links:** valor com máscara pt-BR convertido em centavos; atualização por foco da aba e botão "Atualizar" (sem polling). `refundPending` = "Devolução em andamento" (sem botão de devolver de novo).
- **Página pública:** sem ViaCEP (o CSP não permite); QR só pela imagem `qrCodeImageBase64` do servidor, senão o copia-e-cola em texto (**nenhuma biblioteca de QR adicionada**); polling de 5 s por até 2 min com a aba visível, depois só "Já paguei"; `Referrer-Policy: no-referrer` e `robots noindex` por `<meta>` só enquanto a página está aberta (o cabeçalho de verdade continua do Nginx); as rotas `/api/v1/public/*` nunca levam o `Authorization`.
- **Erros 422 do pagador** viram "Confira o CPF ou CNPJ: …" com o rótulo em português; o texto do servidor não vai para a tela.
- **Cartão** continua fora (v1: Pix e boleto).
- **Testes sem Core real:** `npm run test:e2e:mock` (`playwright.mock.config.ts`, Vite na 5380 + Core de mentira na 5381 em `e2e/mock/mock-core.ts`), com Lighthouse de acessibilidade (9334) e conferência de 360 px. O E2E contra o Core real (`npm run test:e2e`) não cobre as telas novas.

### 5.6 Suporte

- Chave "Permitir que a equipe M.A. Axis entre na minha conta para ajudar" (`PATCH …/support-access`).
- Histórico (`GET …/support-sessions`): data, pessoa da equipe, motivo, duração.

### 5.7 Privacidade

- "Baixar meus dados" (`GET /api/v1/me/export`, salva como arquivo `.json`) e a lista de links de exportação de cada app.
- "Excluir minha conta" (`POST /api/v1/me/delete`) com senha e explicação; trata `OWNER_MUST_TRANSFER` mostrando
  quais empresas precisam de novo dono. Depois de excluir: sai da sessão local e mostra "Sua conta foi excluída".
- "Excluir empresa" (só dono): `POST /api/v1/orgs/:id/delete { password, confirmName }`. A tela pede **a senha e o
  nome da empresa digitado igual** (o Core compara com `trim`, diferenciando maiúsculas). Erros, na ordem em que o
  Core confere: `404` → empresa não encontrada; `422` → "O nome não confere. Digite exatamente: {nome}";
  `403` → "Só o dono pode excluir a empresa"; `401` → "Senha incorreta".

### 5.8 Equipe Maaxis (`/equipe-maaxis`)

Só aparece para `platformRole` `MAAXIS_SUPPORT`/`MAAXIS_ADMIN` (vem de `GET /api/v1/me`). Busca
(`GET /api/v1/support/orgs?q=`, de 2 a 100 caracteres), abre sessão (`POST /api/v1/support/sessions`, motivo
obrigatório, duração 1–12 h), lista sessões abertas com "Encerrar" (`POST …/support/sessions/:id/end`). Depois de
abrir, mostra os links dos apps ativos daquela empresa. Empresa com `supportAccessAllowed = false` → botão desabilitado
com "O dono não liberou o acesso".

### 5.9 Perfil e troca de e-mail

- `PATCH /api/v1/me` com `name`, `phone`, `avatarUrl` (foto: upload com `target: "avatar"`; "Remover foto" manda
  `null`). O e-mail **não** muda por aqui.
- **Trocar e-mail** (`POST /api/v1/me/email { newEmail, password }`, resposta `202`):
  - só com o e-mail atual confirmado; `EMAIL_NOT_VERIFIED` → "Confirme o seu e-mail atual antes de trocá-lo";
  - depois do `202`: "Mandamos um link para {novo e-mail}. A troca só vale quando você clicar nele." O e-mail exibido
    continua o antigo até a confirmação (feita em `/verificar-email`, que chama `POST /api/v1/account/verify-email`);
  - erros: `401 INVALID_CREDENTIALS` → "Senha incorreta"; `409 EMAIL_TAKEN` → "Esse e-mail já é de outra conta";
    `429` → "Muitos pedidos. Tente de novo em uma hora."
- **Reenviar confirmação de e-mail:** a faixa "Confirme o seu e-mail" (Início e Perfil) tem "Reenviar o link".
  **A rota ainda não existe no Core** (lacuna encontrada em 07/12/2026). Até o dono decidir, a faixa mostra só "Procure
  o e-mail da Conta Maaxis na sua caixa de entrada"; não invente rota.

### 5.10 Segurança: senha e aparelhos

- **Trocar senha** (`POST /api/v1/me/password { currentPassword, newPassword }`, resposta `204`): o Core **derruba
  todas as sessões, inclusive a atual**. Depois do `204`: limpar a sessão local do `oidc-client-ts` (sem chamar o
  logout do Core, que já encerrou) e ir para o login com "Senha trocada. Entre de novo com a nova senha."
  Erros: `401` → "Senha atual não confere"; `429` → "Muitas tentativas. Espere 15 minutos."; `422` com
  `errors[].path` → mensagem no campo (inclui "Esta conta ainda não tem senha": mostrar o link "Criar senha pelo
  e-mail", que leva a `/esqueci-senha`).
- **Aparelhos conectados** (`GET /api/v1/me/sessions`): app (`app`), quando entrou, último uso e "Este aparelho"
  (`current: true`). "Sair deste aparelho" → `DELETE /api/v1/me/sessions/:id` com o aviso "Pode levar até 15 minutos
  para sair do outro aparelho". Encerrar a sessão `current` = sair do portal.

### 5.11 Termos de Uso da empresa

O Core registra o aceite com `POST /api/v1/orgs/:id/terms` (só dono, idempotente) e informa `orgTermsAccepted` em
`GET /api/v1/me/orgs`. **Não bloqueia nada** (Core §15.4 item 7); o portal só pede:
- ao criar a empresa (`/empresas/nova`): checkbox obrigatório "Li e aceito os Termos de Uso da empresa" (link do
  documento `ORG_TERMS` de `GET /api/v1/legal/active`); depois do `POST /api/v1/orgs`, chamar o `…/terms`;
- para empresas criadas pelo painel ou antigas: o cartão do Início (§5.1) com o mesmo link e o botão "Aceitar".

## 6. Cliente OIDC do portal

`src/auth/maaxis.ts` exatamente como no contrato §2.3, com `client_id = maaxis-conta`. A API do portal
recebe o access token (`aud = urn:maaxis:api:core`). Erro `401` → renova uma vez → login. A sessão de login no
navegador é do Core: depois de "Sair", o `signoutRedirect` encerra também a sessão do Core.

## 7. Configuração e desenvolvimento local

`.env` (com `.env.example` versionado): `VITE_MAAXIS_ISSUER` (dev: `http://localhost:3030/oidc`),
`VITE_MAAXIS_CLIENT_ID=maaxis-conta`, `VITE_CORE_API_URL` (vazio = mesma origem; em dev também vazio, por causa do
proxy), `VITE_APP_LINKS` (JSON com URL web e Play de cada app; padrão copiado do `ma-hub/src/site.ts`),
`VITE_SUPPORT_WHATSAPP` (número do Suporte Axis só com dígitos [DONO]; o `.env.example` traz o atual,
`5562994069668`).

Desenvolvimento (`../maaxis-core-server/docs/API-INTERACAO.md` §6):
- Vite **na porta 5180** (é a URL cadastrada para `maaxis-conta` em `config/clients.dev.json` do Core; `strictPort: true`).
- No `.env` do Core: `CORE_WEB_URL=http://localhost:5180`.
- **Proxy do Vite para o Core (`http://localhost:3030`) em `/api` e em `/interaction`** (este com o `bypass` do §6 da
  API de interação, para o Vite servir o HTML). O Core **não** responde CORS em `/api/v1`: sem o proxy, o portal não
  funciona em dev. `/oidc` vai direto ao Core (lá o CORS existe, liberado pelo `webOrigins` do cliente).
- O Core roda pelo `README.md` dele (`db:dev:start`, `db:migrate`, `db:seed`, `dev:build` + `dev:api`). Contas
  prontas: `npm run cli:di -- demo:seed` no Core (senha no `README.md` do Core).

Build estático servido pelo Nginx do Core (`../maaxis-core-server/deploy/nginx/conta.conf`), com `index.html` como
fallback de todas as rotas do SPA, inclusive `/interaction/:uid`.

## 8. Testes

- Unitários: validação de CPF/CNPJ, máscaras, mapa de rótulos de funções, `ApiError` e o mapa de mensagens de erro.
- Componentes: telas de login (erros, troca de aba, aceite obrigatório, `screenHint`), formulário da empresa (412,
  `MEMBER` só leitura), equipe (convite por WhatsApp), trocar senha (sai e volta ao login), excluir empresa (senha +
  nome).
- E2E (Playwright + Core local). O `globalSetup`:
  1. no `../maaxis-core-server`: `npm run build`; recria o banco `maaxis_core_web_e2e` por SQL (`DROP DATABASE IF
     EXISTS` / `CREATE DATABASE`, conectando como `postgres` em `127.0.0.1:55434`, como faz o `test/support/db.ts` do
     Core) e roda `node --env-file-if-exists=.env dist/cli/index.js db:migrate` e `… db:seed` com `DATABASE_URL`
     apontando para ele (variáveis de ambiente valem mais que o `.env` do Core);
  2. sobe `node --env-file-if-exists=.env dist/main.api.js` com `DATABASE_URL` desse banco e
     `CORE_WEB_URL=http://localhost:5180`, espera o `/health`; derruba pelo PID no `globalTeardown`;
  3. sobe o Vite na 5180 (`webServer` do Playwright).
- Cenários: (W1) cadastro e login pela interação do cliente `rasttro-web` (o teste intercepta a navegação para
  `http://localhost:5176/auth/callback` e confere `code` e `state`, sem precisar do app); `screen_hint=signup`;
  interação expirada. (W2) entrar no portal, criar empresa com os Termos, convidar **por WhatsApp** (convite por e-mail
  exige e-mail confirmado), aceitar o convite em outro contexto do navegador, ativar app, ver plano, trocar senha e
  voltar ao login. (W3) baixar meus dados, excluir empresa, equipe Maaxis abre e encerra sessão (usuário de plataforma
  criado pela CLI `platform-users` do Core).

## 9. Definição de pronto

- Fluxos do §3 (menos Fase 5) funcionando contra o Core real, em 360 px e em desktop.
- Lighthouse acessibilidade ≥ 95 nas telas de login.
- Nenhum texto técnico visível ao usuário.
- `typecheck`, `lint`, `test`, `api:check`, `build` e E2E verdes.
- `CLAUDE.md` do repo com: "@project.md", comandos e a regra de linguagem simples; `README.md` com o passo a passo de dev.

## 10. Marcos

Cada marco termina com os testes indicados verdes e uma parada para revisão do dono.

| Marco | Entrega | Pronto quando |
|---|---|---|
| **W0 Fundação** | Fundação do `painel-controle-web` (Vite, Panda com o tema Maaxis, design system, ESLint, Vitest); tipos gerados (`api:types`, `api:check`) e `src/api/client.ts` com `ApiError` e mapa de mensagens; layout público e logado vazios; 404; proxy e `.env.example`; Playwright configurado com o `globalSetup` do §8 | `typecheck`, `lint`, `test`, `build` verdes; E2E de fumaça: o Vite abre e `/api/v1/legal/active` responde pelo proxy |
| **W1 Telas de login** | §4 inteiro: interação (entrar, criar conta, cancelar, erros, `screenHint`), esqueci/redefinir senha, verificar e-mail, prévia do convite | componentes e E2E W1 do §8 verdes. **Libera o piloto do Rasttro (F2a).** |
| **W2 Portal** | §6 (cliente OIDC) e §5.1–5.6, 5.9–5.11: início, perfil, segurança, empresas, termos, equipe, aplicativos, plano, suporte; aceite de convite; papéis do §3.1 | componentes e E2E W2 verdes |
| **W3 Fechamento** | §5.7 privacidade, §5.8 equipe Maaxis, revisão de acessibilidade (Lighthouse) e de 360 px, textos | §9 inteiro. **Libera a F2b.** |

Recebimentos (§5.5.1 e §5.5.2): implementados na F5 (08/12/2026), testados só contra o Core de mentira; falta a rodada contra o Core real com o axis-pay.
