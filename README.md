# maaxis-core-web

Telas de login e portal "Minha conta Maaxis" (`https://conta.ma-axis.com.br`). Especificação: [`project.md`](project.md).
Backend: `../maaxis-core-server` (este repositório não o altera).

## Desenvolvimento

Requisitos: Node 24+, o `maaxis-core-server` ao lado e o Postgres de desenvolvimento dele.

```bash
# 1. Core (uma vez; detalhes no README do maaxis-core-server)
cd ../maaxis-core-server
npm install && npm run db:dev:start          # Postgres descartável em 127.0.0.1:55434
cp .env.example .env                         # preencha as chaves e acrescente CORE_WEB_URL=http://localhost:5180
npm run db:migrate && npm run db:seed
npm run dev:build                            # terminal 1 (tsc em watch)
npm run dev:api                              # terminal 2 (Core em http://localhost:3030)
npm run cli:di -- demo:seed                  # opcional: contas de demonstração (senha no README do Core)

# 2. Este repositório
cd ../maaxis-core-web
cp .env.example .env
npm install
npm run dev                                  # http://localhost:5180 (porta fixa: é a URL cadastrada no Core)
```

O Vite encaminha `/api` e `/interaction/*/api` ao Core (`vite.config.ts`). O Core **não** responde CORS em `/api/v1`,
então abrir o portal sem esse proxy não funciona.

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite na porta 5180 com o proxy para o Core |
| `npm run typecheck` | gera o Panda (`styled-system/`) e confere os tipos (`tsc -b`) |
| `npm run lint` | ESLint (sem `any`, sem `console` no código da aplicação) |
| `npm test` | Vitest (unitários e de componente, jsdom) |
| `npm run api:types` | regera `src/api/schema.d.ts` a partir de `../maaxis-core-server/docs/openapi-public.yaml` |
| `npm run api:check` | falha se `schema.d.ts` divergir do OpenAPI atual do Core (pula com aviso se o Core não estiver ao lado) |
| `npm run test:e2e` | Playwright contra o Core real (veja abaixo) |
| `npm run test:e2e:mock` | Playwright das telas de Recebimentos e `/pagar/:token` contra um Core de mentira (Vite 5380, mock 5381; sem Postgres) |
| `npm run build` | `panda codegen`, `tsc -b` e `vite build` |

Os tipos da API são **sempre gerados** (`src/api/schema.d.ts` vai para o git). Mudou o Core → `npm run api:types` e commite.

## Portal (W2)

Rotas protegidas (exigem login; sem sessão o portal leva ao login do Core): `/` (início), `/perfil`, `/seguranca`,
`/privacidade`, `/empresas/nova`, `/empresas/:id` (dados, `equipe`, `aplicativos`, `recebimentos`, `plano`, `suporte`) e, só para a equipe Maaxis, `/equipe-maaxis`. Públicas: `/pagar/:token` (página de pagamento do link; Pix e boleto), `/entrar`, `/esqueci-senha`,
`/redefinir-senha`, `/verificar-email`, `/convite/:token`, `/auth/callback` e `/interaction/:uid` (telas de login do Core).

Valores do dono: `VITE_SUPPORT_WHATSAPP` (WhatsApp do Suporte Axis), `VITE_APP_LINKS` (JSON com os endereços dos apps, por
exemplo `{"dita":{"webUrl":"https://www.dita.app.br"}}`; o que faltar usa o padrão do `ma-hub`) e o texto do
Suporte Axis em `src/content/suporte-axis.ts` (provisório).

## Testes de ponta a ponta

`npm run test:e2e` compila o `../maaxis-core-server`, recria o banco **`maaxis_core_web_e2e`** (nunca o de desenvolvimento) no
Postgres de dev (porta 55434; rode `npm run db:dev:start` no Core antes), aplica migrations e seeds, sobe o Core numa
porta própria e sobe o Vite na 5180. No fim derruba o Core pelo PID. O `.env` do Core só fornece as chaves; banco, URLs e e-mail
(sem SMTP: nada sai) são definidos pelo teste. Se o Core de desenvolvimento estiver ligado na 3030, pare-o ou rode com
`E2E_CORE_PORT=3031`. Para pular a compilação do Core: `E2E_SKIP_CORE_BUILD=1`. Log do Core nos testes: `.e2e/core.log`.

O `globalSetup` também cria, pela CLI `platform-users:create` do Core, uma pessoa da equipe Maaxis (`PLATFORM_USER` em
`e2e/env.ts`) para o E2E da tela `/equipe-maaxis`. O Lighthouse (`e2e/a11y-lighthouse.spec.ts`) abre o Chrome na porta de
depuração 9333 (`E2E_CDP_PORT` troca) e exige acessibilidade ≥ 95 nas telas de login e do portal, nos temas escuro e claro.
`e2e/w3-360px.spec.ts` confere, em 360 px, que nenhuma tela rola de lado e que toda área de toque tem 44 px ou mais.
