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

Rode `npm run up` após mudanças. O Docker atualiza as imagens com o código da cópia e instala dependências com npm ci. Nem a criação de .env nem a instalação manual de pacotes são necessárias. Se a faixa de rede escolhida colidir com outra rede, defina BALCAO_SUBNET com uma sub-rede privada livre para aquela cópia.

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| Admin | admin@balcao.dev | Admin@123 |
| Atendente | agente@balcao.dev | Agente@123 |
| Cliente | cliente@balcao.dev | Cliente@123 |

Use essas contas somente no ambiente local. A senha de assinatura dos tokens fica em .balcao/key, fora do Git.

## Gates

[Orquestrador](scripts/local.mjs) · [Análise](scripts/gates.mjs) · [Hook](.githooks/pre-commit)

O comando completo verifica a árvore de trabalho, inclusive arquivos novos. O container é descartável e roda sem rede. Cada falha informa a regra, o arquivo e, quando aplicável, o símbolo ou pacote. A execução coleta os problemas antes de sair com erro. Depois de mudar dependências ou o schema, repita a subida para atualizar a imagem.

| ID | Ferramenta | Regra |
|---|---|---|
| G1 | TypeScript | Tipos da API e do frontend com os respectivos tsconfigs. |
| G2 | ESLint e typescript-eslint | Rejeita import ou variável sem uso e any explícito. Parâmetros de assinatura obrigatória usam prefixo sublinhado. Avisos também falham. |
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

- **Isolamento.** O caminho real da cópia gera um identificador para Compose, imagem, sub-rede e banco. O Postgres não publica porta no host. O Docker reserva portas livres para API e web. O proxy do Vite usa o DNS da rede da cópia. O worker lê apenas o banco dessa rede. Cada cópia mantém arquivos em .balcao/uploads.
- **Prontidão.** A API aplica migrations depois que o Postgres aceita conexões. O front verifica /api/health por meio do proxy. A seed usa upsert por e-mail e IDs estáveis de chamado, sem recriar respostas nem sobrescrever o trabalho do usuário.
- **Camadas.** A composição em [application.ts](api/src/services/application.ts) liga serviços a repositórios. Relatórios e saúde saíram das rotas. Um erro de aplicação e um contrato de upload substituíram a dependência de HTTP nos serviços. A integração de IA concentra a sugestão de resposta. A formatação da notificação saiu do serviço de chamados para eliminar o ciclo.
- **Tipagem e manutenção.** Contratos locais no frontend substituem o import cruzado. Foram removidos utilitários abandonados, exports sem consumidores e as dependências diretas lodash e axios. A configuração concentra o acesso ao ambiente.
- **Documentação.** [AGENTS.md](AGENTS.md) é o índice operacional. [CLAUDE.md](CLAUDE.md) aponta para ele. O [registro de incidentes](docs/incidentes.md) liga cada erro observado à prevenção e ao commit.

## Evidências

[Relatório de ensaio](docs/evidencias/README.md) · [Cópia A com anexo](docs/evidencias/copia-a.png) · [Cópia B](docs/evidencias/copia-b.png)
