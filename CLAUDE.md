@project.md

# maaxis-core-web

Telas de login e portal "Minha conta Maaxis" (`conta.ma-axis.com.br`). Backend: `../maaxis-core-server`
(`project.md` §7, §8, §15.3; contrato em `../maaxis-core-server/docs/CONTRATO-INTEGRACAO.md`).

## Regras
- Fundação copiada do `../painel-controle-web` (React 19, Vite 8, Panda CSS, TanStack Query, RHF + Zod).
- Linguagem simples para comerciante leigo: nada de "token", "OIDC", "organização" na tela ("conta", "empresa", "negócio").
- Bordas no Panda: `borderBottomWidth/Style/Color` explícitos.
- Telas de login funcionam em 360 px, com botões de 48 px e contraste AA.
