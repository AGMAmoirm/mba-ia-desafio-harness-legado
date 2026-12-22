# Incidentes de implementação

Erros reais dos agentes (Codex, sessão principal e subagente revisor) durante a instalação do harness, em 19/12/2026. Para cada um: o que aconteceu, quando, a evidência e a mudança de harness que impede a repetição, com o hash do commit. Os hashes identificam a correção, não a introdução da falha.

Fontes da evidência: o histórico do Git (`git show --stat <hash>`) e os registros locais das sessões do Codex (`~/.codex/sessions/2026/12/19/`, não versionados porque contêm dados da conta). Os trechos entre aspas são cópias literais da saída registrada nessas sessões. Horários em Brasília (UTC−3).

> Revisão de 21/12/2026: datas e evidências acrescentadas a cada entrada. O antigo incidente 1 (porta 5432 recusada) era um problema do ambiente, não um erro de agente; foi movido para o fim, como observação, e substituído pelo incidente 1 abaixo.

## 1 · Gates com pontos cegos: G10 sem `.jsx`/`.mjs`/`.cjs` e G11 enganado por alias

- **Quando:** 19:46:39, na revisão do subagente avaliador (`avaliador_balcao`) sobre `61325b9`.
- **O que aconteceu:** o agente implementador configurou o Knip (G10) com extensões diferentes das que `sources()` analisava e escreveu G11 como regex sobre o nome `PrismaClient`. Um `import { PrismaClient as ORM } from '@prisma/client'` seguido de `new ORM()` fora de `repositories/` passava, e arquivos `.mjs`/`.cjs` (e `.jsx` na API) ficavam fora da busca de código morto. O revisor registrou: "alinhar as extensões do Knip às de `sources()` para incluir `.mjs` e `.cjs` nos dois projetos e `.jsx` na API. G11 também pode reconhecer `PrismaClient` importado sob outro nome."
- **Mudança no harness:** `scripts/api.json` e `scripts/web.json` passam a cobrir `**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}`; `scripts/gates.mjs` resolve os nomes locais importados de `@prisma/client` antes de procurar `new`. Arquivos temporários com cada extensão e com o alias foram usados para conferir.
- **Commit:** `65b9f81` (19:47:27), só `scripts/` (`api.json`, `gates.mjs`, `local.mjs`, `web.json`).

## 2 · Caixa-preta disparada antes da prontidão

- **Quando:** 19:39:44.
- **O que aconteceu:** o agente iniciou a suíte `blackbox/` depois de uma espera fixa de cinco segundos, com a API ainda subindo. Saída registrada: "Tests  24 failed | 27 passed (51)". A mesma suíte passou integralmente depois que a API respondeu.
- **Mudança no harness:** healthchecks no Compose (a API depende do banco saudável; o front só fica saudável quando `/api/health` responde através do proxy) e subida com `--wait --wait-timeout 180`, terminando só depois da seed.
- **Commit:** `c1bec4a` (19:40:34): `docker-compose.yml`, `scripts/local.mjs`, `.githooks/pre-commit` e afins.

## 3 · O relatório do Vitest lido do lugar errado

- **Quando:** 19:34:59.
- **O que aconteceu:** a primeira versão de G3 interpretava o stdout do Vitest como JSON. O Vitest escreve uma mensagem antes do relatório e a conversão falhou mesmo com os testes passando. Saída registrada: "G3 api/src falha da ferramenta: SyntaxError: Unexpected token 'J', "JSON repor"... is not valid JSON".
- **Mudança no harness:** G3 passa `--outputFile` ao Vitest e lê os resultados do arquivo; a ausência do relatório continua reprovando o gate.
- **Commit:** `6236a2a` (19:35:40), só `scripts/gates.mjs`.

## 4 · Tipos resolvidos a partir do diretório errado

- **Quando:** 19:34:59.
- **O que aconteceu:** o programa TypeScript de G1 resolvia `vite/client` a partir da raiz, e o front recebeu erros falsos. Saída registrada: "G1 web/tsconfig.json 0 TS2688 Cannot find type definition file for 'vite/client'", mais três TS2339 sobre `import.meta.env`.
- **Mudança no harness:** G1 passa ao compilador o caminho absoluto de cada `tsconfig.json`. Os quatro erros sumiram sem alterar tipos do Vite nem excluir arquivos.
- **Commit:** `b49af82` (19:35:50), só `scripts/gates.mjs`.

## 5 · Front "pronto" respondendo erro do Vite

- **Quando:** 19:40:22.
- **O que aconteceu:** na primeira sondagem pelo nome do serviço, o Vite recusou o host. Saída registrada: "Blocked request. This host ("web") is not allowed." O agente vinha tratando qualquer resposta do front como ambiente pronto.
- **Mudança no harness:** o healthcheck do `web` passa a exigir resposta HTTP de sucesso de `http://web:5173/api/health`, isto é, atravessando o proxy do Vite até a API da cópia. Um front que responde erro não conta mais como pronto.
- **Commit:** `c1bec4a` (19:40:34), `docker-compose.yml`. A linha `allowedHosts: ['web']` em `web/vite.config.ts` entrou no commit de refatoração `29de3b3`, que mistura código da aplicação; por isso a referência de harness é `c1bec4a`.

## Observação de ambiente (não é erro de agente)

- **Quando:** 19:31:17, ao subir o legado do jeito original (projeto Compose `mba-04-09-base`).
- **O que aconteceu:** o Windows recusou publicar o Postgres em `127.0.0.1:5432` ("ports are not available: exposing port TCP 127.0.0.1:5432 ... bind: An attempt was made to access a socket in a way forbidden by its access permissions"). A porta estava reservada pelo sistema, não ocupada por erro do agente.
- **Consequência no harness:** o Postgres deixou de publicar porta no host (a API o alcança pela rede interna) e as portas de API e front passaram a ser escolhidas pelo Docker. Commit `c1bec4a`.
