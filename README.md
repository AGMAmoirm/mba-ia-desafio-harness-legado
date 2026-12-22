# Balcão · ambiente isolado e gates para agentes

A API Express, o worker de triagem, o PostgreSQL e o frontend React/Vite rodam em quatro containers por cópia. A IA usa o modo fake e dispensa chave. A entrega preserva o contrato HTTP do [legado](https://github.com/devfullcycle/mba-ia-desafio-harness-legado).

## Como rodar

Use Git, Node.js LTS 22.13 ou superior com npm e Docker com Compose v2 e suporte a `--wait`. Execute na raiz de um clone em Linux ou macOS, ou use Linux pelo WSL2. A primeira construção precisa de internet. O Docker deve ter acesso à pasta do projeto e ao diretório temporário do sistema. O kit oficial usa Bash.

```sh
npm run up
npm run gates
npm run down
```

A primeira linha já deixa o sistema em execução. Abra o endereço **Front** impresso no terminal. A saída também mostra API, projeto Compose, nome do banco e caminho absoluto dos anexos. Os endereços são locais. A segunda linha executa os gates isoladamente. A terceira encerra os quatro serviços e a rede da cópia, preservando volume e anexos.

Rode `npm run up` após mudanças. O Docker atualiza as imagens com o código da cópia e instala dependências com npm ci. Nem a criação de .env nem a instalação manual de pacotes são necessárias. A tag da imagem é derivada dos lockfiles, do Dockerfile, do schema do Prisma e do `eslint.config.mjs`: quando um deles muda, `npm run gates` reconstrói a imagem sozinho.

A sub-rede da cópia é escolhida pelo Docker. Para fixá-la (VPN ou conflito de faixa), defina `BALCAO_SUBNET`: o script aplica `docker-compose.subnet.yml`. Se o Docker não tiver faixa livre (`all predefined address pools have been fully subnetted`), a subida tenta de novo com uma faixa derivada do caminho da cópia, guarda-a em `.balcao/subnet` (fora do Git) e a imprime. A API e o worker rodam com o UID/GID de quem executa a subida, para os anexos em `.balcao/uploads` não ficarem com dono root no Linux.

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| Admin | admin@balcao.dev | Admin@123 |
| Atendente | agente@balcao.dev | Agente@123 |
| Cliente | cliente@balcao.dev | Cliente@123 |

Use essas contas somente no ambiente local. A senha de assinatura dos tokens fica em .balcao/key, fora do Git.

## Gates

[Orquestrador](scripts/local.mjs) · [Análise](scripts/gates.mjs) · [Hook](.githooks/pre-commit)

O comando completo verifica a árvore de trabalho, inclusive arquivos novos, copiada para um diretório limpo dentro do container (arquivos apagados na cópia não sobrevivem da imagem). O container é descartável e roda sem rede. Cada falha informa a regra, o arquivo e, quando aplicável, o símbolo ou pacote. A execução coleta os problemas antes de sair com erro. Depois de mudar dependências ou o schema, a próxima execução reconstrói a imagem; repita a subida para os serviços usarem a nova versão.

| ID | Ferramenta | Regra |
|---|---|---|
| G1 | TypeScript | Tipos da API e do frontend com os respectivos tsconfigs. |
| G2 | ESLint e typescript-eslint ([eslint.config.mjs](eslint.config.mjs)) | Rejeita import ou variável sem uso e any explícito. Parâmetros de assinatura obrigatória usam prefixo sublinhado. Avisos também falham. |
| G3 | Vitest | Todos os testes unitários da API em src, sem depender de banco. |
| G4 | AST TypeScript | HTTP não importa Prisma nem repositórios. |
| G5 | AST TypeScript | Acesso a process.env e import.meta.env só nas respectivas pastas config. |
| G6 | AST TypeScript | Serviços não importam Express, Multer ou HTTP, inclusive como tipo. |
| G7 | AST TypeScript | OpenAI só em api/src/integrations. |
| G8 | Resolução TypeScript | O frontend não importa arquivos da API, inclusive tipos. |
| G9 | Grafo de módulos TypeScript | Cada arquivo que participa de ciclo é reportado, inclusive fora dos pontos de entrada. |
| G10 | Knip | Arquivos, exports de valor e tipo e dependências sem uso. Os pontos de entrada estão em [API](scripts/api.json) e [web](scripts/web.json). |
| G11 | AST TypeScript | Construir PrismaClient só em repositories. O worker antigo criava outro cliente fora da configuração compartilhada. |
| G12 | AST TypeScript | Não fixar endereço HTTP local em web/src. A URL antiga fazia uma cópia enviar dados para outra, inclusive no envio e download de anexos. |

A subida ativa o hook por core.hooksPath relativo à raiz de cada worktree. O pre-commit roda G1 e G2 sobre o conteúdo do índice do Git, mesmo se a cópia em disco tiver outras alterações.

### Provar os bloqueios

Use uma cópia limpa depois da subida. O kit restaura cada alteração e guarda os logs em uma pasta temporária.

```sh
bash kit-gates/verificar.sh . "npm run gates"
```

Para as duas regras próprias, em um clone limpo sem os arquivos prova-g11.ts e prova-g12.ts, execute cada bloco separadamente. Espere saída não zero e a linha do ID esperado. G10 também pode acusar o arquivo recém-criado.

```sh
cp examples/cliente.ts.modelo api/src/services/prova-g11.ts
npm run gates
rm api/src/services/prova-g11.ts
```

```sh
cp examples/origem.ts.modelo web/src/prova-g12.ts
npm run gates
rm web/src/prova-g12.ts
```

## Decisões

- **Isolamento.** O caminho real da cópia gera um identificador para Compose, imagem e banco (e, só se preciso, a sub-rede). O Postgres não publica porta no host. O Docker reserva portas livres para API e web. O proxy do Vite usa o DNS da rede da cópia. O worker lê apenas o banco dessa rede. Cada cópia mantém arquivos em .balcao/uploads.
- **Prontidão.** A API aplica migrations depois que o Postgres aceita conexões. O front verifica /api/health por meio do proxy. A seed usa upsert por e-mail e IDs estáveis de chamado, sem recriar respostas nem sobrescrever o trabalho do usuário.
- **Camadas.** A composição em [application.ts](api/src/services/application.ts) liga serviços a repositórios. Relatórios e saúde saíram das rotas. Um erro de aplicação e um contrato de upload substituíram a dependência de HTTP nos serviços. A integração de IA concentra a sugestão de resposta. A formatação da notificação saiu do serviço de chamados para eliminar o ciclo.
- **Configuração.** `DATABASE_URL` é obrigatório, como no legado. `JWT_SECRET` tem valor fixo só em development e test; com `NODE_ENV=production` a API não sobe sem ele. A subida gera uma chave por cópia em `.balcao/key`. Imagens fixadas em `node:22.24.0-bookworm` e `postgres:16.16`.
- **Comportamento preservado.** `getDetails` mantém a resposta do legado: se o chamado sumir entre a autorização e a leitura dos detalhes (não há rota que apague chamados), a API responde 500 `internal_error`, como antes, em vez de um 404 novo. A suíte `blackbox/` da base (51 testes) passa.
- **Tipagem e manutenção.** Contratos locais no frontend substituem o import cruzado. Foram removidos utilitários abandonados, exports sem consumidores e as dependências diretas lodash e axios. A configuração concentra o acesso ao ambiente.
- **Documentação.** [AGENTS.md](AGENTS.md) é o índice operacional. [CLAUDE.md](CLAUDE.md) aponta para ele. O [registro de incidentes](docs/incidentes.md) liga cada erro observado à prevenção e ao commit.

## Evidências

[Relatório de ensaio](docs/evidencias/README.md) · [Cópia A com anexo](docs/evidencias/copia-a.png) · [Cópia B](docs/evidencias/copia-b.png)
