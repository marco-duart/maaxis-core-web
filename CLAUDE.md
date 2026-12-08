@project.md

# maaxis-core-web

Telas de login e portal "Minha conta Maaxis" (`conta.ma-axis.com.br`). Backend: `../maaxis-core-server`
(`project.md` §7, §8, §15.3 e §15.4; contrato em `../maaxis-core-server/docs/CONTRATO-INTEGRACAO.md`).

## Comandos
- `npm run dev` (Vite em 5180) · `npm run typecheck` · `npm run lint` · `npm test` · `npm run api:check` · `npm run build`
- `npm run test:e2e:mock`: E2E de Recebimentos e `/pagar/:token` contra um Core de mentira (`e2e/mock/`, portas 5380/5381; sem Postgres nem Core real).
- `npm run api:types` regera `src/api/schema.d.ts` quando o Core muda.
- `npm run test:e2e` (Playwright contra o Core real; precisa do Postgres de dev do Core; `E2E_SKIP_CORE_BUILD=1` pula a compilação do Core). Inclui o Lighthouse de acessibilidade (meta ≥ 95) e a conferência de 360 px.

## Regras
- Fundação copiada do `../painel-controle-web` (React 19, Vite 8, Panda CSS, TanStack Query, RHF + Zod).
- Formatos da API: `../maaxis-core-server/docs/openapi-public.yaml` é a fonte da verdade. Tipos só gerados (`npm run api:types`), nunca escritos à mão; o Core mudou → regenere e commite `src/api/schema.d.ts`.
- Este repositório não altera o Core. Faltou rota ou campo no Core → pare e avise o dono; não invente rota.
- Linguagem simples para comerciante leigo: nada de "token", "OIDC", "organização" na tela ("conta", "empresa", "negócio").
- Bordas no Panda: `borderBottomWidth/Style/Color` explícitos.
- Telas de login funcionam em 360 px, com botões de 48 px e contraste AA.
- Valores do dono ([DONO]) vêm de `.env` ou de `src/content/`, nunca espalhados no código.
- Dev: Vite na porta 5180 com proxy de `/api` e `/interaction` para o Core (`project.md` §7).
- Recebimentos (`src/features/payments`): credenciais e dados de quem paga só na memória do formulário (nada em storage, URL ou log); `/pagar/:token` fica fora do layout do portal, sem ViaCEP e sem `Authorization`.
