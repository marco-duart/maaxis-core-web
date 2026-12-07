# maaxis-core-web: telas de login e portal "Minha conta Maaxis"

> **Status:** especificação v1.0 · **Data:** 25/11/2026 · **Começa quando:** marco M1 do `maaxis-core-server`
> verde (`../maaxis-core-server/project.md` §21); as telas de login (§4) vêm antes do portal (§5), porque o piloto do
> Rasttro só precisa delas
>
> Front-end do Maaxis Core, servido em `https://conta.ma-axis.com.br`. Leia antes:
> `../maaxis-core-server/project.md` (§7 identidade, §8 organizações, §10 planos, §11 suporte, §15.3 API do portal) e
> `../maaxis-core-server/docs/CONTRATO-INTEGRACAO.md` (§2.3 cliente OIDC web).
>
> É a **primeira tela que o comerciante leigo vê** em qualquer app da Maaxis. Prioridade absoluta:
> simplicidade, letras grandes, linguagem do dia a dia, nada de termo técnico ("token", "OIDC", "organização"
> não aparecem na tela: usar "conta", "empresa", "negócio").

---

## 1. Papel do repositório

1. **Telas de interação do login** (`/interaction/:uid`): entrar, criar conta, abortar. Mostram a marca do app
   que pediu o login ("Entrar no **Dita** com sua conta Maaxis").
2. **Telas de conta fora do login:** esqueci a senha, redefinir senha, verificar e-mail, aceitar convite.
3. **Portal** (logado): perfil, segurança, empresas, membros, aplicativos, plano, suporte, privacidade.
4. **Área da equipe Maaxis** (logado com papel de plataforma): abrir sessão de suporte.

Não tem backend próprio: fala só com o Core (`/interaction/:uid/api/*`, `/api/v1/*`) no mesmo domínio.

## 2. Stack

Igual ao `painel-controle-web` (copiar a fundação de lá): React 19 · Vite 8 · TypeScript strict · Panda CSS
(tema próprio "Maaxis", escuro por padrão, com modo claro) · React Router · TanStack Query 5 · React Hook
Form + Zod · `oidc-client-ts` (o portal é o cliente OIDC `maaxis-conta`) · lucide-react · Vitest + Testing
Library · Playwright (E2E contra um Core local).

Tokens visuais: os mesmos do site `ma-hub` (`src/styles/tokens.css`: fundo `#070914`, superfícies `#10152a`,
texto `#eef1ff`, destaque `#8f94ff` → `#38bdf8`, fontes Space Grotesk nos títulos e Inter no texto). Nas
telas de login o destaque usa a `brandColor` do app que pediu o login (vem de `GET …/api/details`).

## 3. Rotas

| Rota | Login? | Tela |
|---|---|---|
| `/interaction/:uid` | não | Entrar / Criar conta (abas) |
| `/esqueci-senha` | não | pede o e-mail; resposta sempre "Se existir uma conta com esse e-mail, mandamos um link" |
| `/redefinir-senha?token=` | não | nova senha + confirmar |
| `/verificar-email?token=` | não | confirma e mostra "E-mail confirmado" com botão para o portal |
| `/convite/:token` | não → pede login | mostra "*Pastelaria do Zé* convidou você para …" e "Aceitar" |
| `/auth/callback` | — | retorno do OIDC do portal |
| `/` | sim | Início: meus aplicativos e minhas empresas |
| `/perfil` | sim | nome, foto, telefone (WhatsApp), e-mail (troca com verificação) |
| `/seguranca` | sim | trocar senha, aparelhos conectados (sessões) com "Sair deste aparelho" |
| `/empresas/nova` | sim | cadastrar negócio |
| `/empresas/:id` | sim | dados da empresa (nome, WhatsApp, documento, endereço, logo, cores) |
| `/empresas/:id/equipe` | sim | membros, papéis, acesso por app, convites |
| `/empresas/:id/aplicativos` | sim | ativar/desativar Dita, MostraAi, Profyla; links para abrir cada um |
| `/empresas/:id/plano` | sim | plano atual, validade, o que está liberado, como contratar o Suporte Axis |
| `/empresas/:id/suporte` | sim | permitir acesso da equipe Maaxis; histórico de sessões |
| `/empresas/:id/recebimentos` | sim | (Fase 5) conectar Mercado Pago, transações de todos os apps, links de pagamento |
| `/pagar/:token` | não | (Fase 5) página pública do link de pagamento (quem paga não tem conta) |
| `/privacidade` | sim | baixar meus dados, excluir conta, excluir empresa |
| `/equipe-maaxis` | sim + papel de plataforma | buscar empresa e abrir/encerrar sessão de suporte |

Rotas desconhecidas → página 404 simples com "Voltar".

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
- Erros com texto humano: `INVALID_CREDENTIALS` → "E-mail ou senha não conferem."; bloqueado → "Muitas
  tentativas. Espere 15 minutos ou redefina a senha."; `EMAIL_TAKEN` no cadastro → "Já existe uma conta com
  esse e-mail. Quer entrar?" (troca para a aba Entrar com o e-mail preenchido).
- Link discreto "Cancelar" → `POST …/api/abort`.
- Acessível: foco no primeiro campo, `autocomplete` correto (`email`, `current-password`,
  `new-password`, `tel`), botões com 48 px de altura, contraste AA, funciona em 360 px de largura.

### 4.2 Convite

`GET /api/v1/invitations/:token` (público) → empresa, quem convidou, papel e apps. Sem login: botão "Entrar
para aceitar" guarda o token no `sessionStorage` e faz login do portal; na volta, aceita
(`POST /api/v1/invitations/:token/accept`) e mostra "Pronto! Você já pode abrir: [Dita] [MostraAi]" com os
links dos apps liberados.

## 5. Portal (detalhe)

### 5.1 Início (`/`)

- Cartões dos 4 aplicativos com ícone (os mesmos do ma-hub), frase curta e botões "Abrir no navegador" e
  "Baixar no Google Play" (links do `ma-hub/src/site.ts`). Cartão do app que a empresa ainda não ativou mostra
  "Ativar grátis".
- Lista "Minhas empresas" com papel ("Dono", "Administrador", "Equipe") e selo do plano ("Gratuito" ou
  "Suporte Axis").
- Sem empresa: chamada "Cadastre o seu negócio" (Rasttro e o app Cliente do MostraAi não precisam disso, e o
  texto deixa claro: "Você só precisa disso se tem um negócio").

### 5.2 Empresa

- Formulário com os campos do Core §8.1; documento com validação de dígitos (CPF/CNPJ) no navegador; CEP
  preenche endereço pelo ViaCEP (opcional, sem chave).
- Logo: upload direto ao Cloudinary com assinatura do Core (`POST /api/v1/uploads/cloudinary-signature`),
  recorte quadrado.
- Cores da marca com seletor + prévia ("assim fica seu cardápio no MostraAi").
- Edição com `If-Match` da versão carregada; `412` → "Alguém mudou esses dados agora há pouco. Recarregamos
  para você." e recarrega.

### 5.3 Equipe

- Tabela: nome, e-mail, papel ("Dono", "Administrador", "Equipe"), acessos por app (chips: "Dita:
  atendente", "MostraAi: garçom", "Profyla: recrutador"), ações.
- "Convidar pessoa": e-mail **ou** WhatsApp; papel; marcar apps. Convite só por WhatsApp → mostra o botão
  "Enviar pelo WhatsApp" com o `inviteUrl`.
- `PLAN_LIMIT` (`org.max_members`) → cartão padrão do Suporte Axis (§5.5).

### 5.4 Aplicativos

Ativar/desativar com confirmação. Desativar explica: "Os dados ficam guardados. Você pode ativar de novo
quando quiser."

### 5.5 Plano

- Plano atual e validade.
- Tabela simples "Gratuito × Suporte Axis" gerada a partir de `features` (rótulos em português num mapa
  `featureLabels.ts`; chave sem rótulo não aparece).
- Bloco "O que é o Suporte Axis": texto do dono [DONO] + botão "Quero o Suporte Axis" →
  `https://wa.me/5562994069668?text=Olá! Quero contratar o Suporte Axis para a empresa {nome}.`
- Mesmo componente `PlanLimitCard` usado em qualquer `PLAN_LIMIT` no portal.

### 5.5.1 Recebimentos (Fase 5, `../maaxis-core-server/project.md` §14)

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

### 5.5.2 Página de pagamento (`/pagar/:token`, pública)

- Logo e nome da empresa, descrição, valor e validade; escolha da forma (Pix ou boleto na v1); só os dados que o
  pagamento exige, com os erros de campo devolvidos pelo Core.
- Pix: QR Code, "Copiar código" e contagem até expirar; a página consulta a situação a cada 5 s enquanto aberta e
  mostra "Pagamento recebido" sozinha. Boleto: linha digitável com "Copiar" e botão do PDF.
- Link pago, vencido ou cancelado → mensagem clara, sem formulário. Sem login, sem rastreadores, `noindex`.

### 5.6 Suporte

- Chave "Permitir que a equipe M.A. Axis entre na minha conta para ajudar" (`PATCH …/support-access`).
- Histórico: data, pessoa da equipe, motivo, duração.

### 5.7 Privacidade

- "Baixar meus dados" (`GET /api/v1/me/export`) e a lista de links de exportação de cada app.
- "Excluir minha conta" com senha e explicação; trata `OWNER_MUST_TRANSFER` mostrando quais empresas precisam
  de novo dono.
- "Excluir empresa" (só dono): exige digitar o nome da empresa.

### 5.8 Equipe Maaxis (`/equipe-maaxis`)

Só aparece para `platformRole` `MAAXIS_SUPPORT`/`MAAXIS_ADMIN`. Busca (`GET /api/v1/support/orgs?q=`), abre
sessão (motivo obrigatório, duração 1–12 h), lista sessões abertas com "Encerrar". Depois de abrir, mostra os
links dos apps ativos daquela empresa.

## 6. Cliente OIDC do portal

`src/auth/maaxis.ts` exatamente como no contrato §2.3, com `client_id = maaxis-conta`. A API do portal
recebe o access token (`aud = urn:maaxis:api:core`). Erro `401` → renova uma vez → login.

## 7. Configuração

`.env`: `VITE_MAAXIS_ISSUER`, `VITE_MAAXIS_CLIENT_ID=maaxis-conta`, `VITE_CORE_API_URL` (vazio = mesma
origem), `VITE_APP_LINKS` (JSON com URL web e Play de cada app; padrão copiado do `ma-hub/src/site.ts`).

Build estático servido pelo Nginx do Core (`../maaxis-core-server/project.md` §19), com `index.html` como fallback de
todas as rotas do SPA, inclusive `/interaction/:uid`.

## 8. Testes

- Unitários: validação de CPF/CNPJ, máscaras, mapa de rótulos de funções, tratamento de erros da API.
- Componentes: telas de login (erros, troca de aba, aceite obrigatório), formulário da empresa (412), equipe
  (convite por WhatsApp).
- E2E (Playwright + Core local com banco descartável): criar conta pela interação de um cliente de teste,
  voltar ao "app" com código, entrar no portal, criar empresa, convidar, aceitar convite em outra sessão,
  ativar app, ver plano.

## 9. Definição de pronto

- Fluxos do §3 funcionando contra o Core real, em 360 px e em desktop (os de Recebimentos, na F5, contra o Core
  ligado ao simulador do axis-pay; o teste com dinheiro de sandbox fica para a fase de testes).
- Lighthouse acessibilidade ≥ 95 nas telas de login.
- Nenhum texto técnico visível ao usuário.
- `CLAUDE.md` do repo com: "@project.md", comandos e a regra de linguagem simples.
