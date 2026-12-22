# Balcão · índice operacional

Use a raiz da cópia, Node.js 22.13+ LTS, Git e Docker com Compose v2.
No Windows, use Linux via WSL2. No macOS, habilite o acesso à pasta pelo Docker.

- `npm run up` prepara banco, seed, API, worker, front e hook.
- Leia os endereços, projeto, banco e pasta de anexos na saída da sua cópia.
- `npm run gates` verifica G1–G12. Corrija todas as linhas antes de concluir.
- `npm run down` encerra só esta cópia e preserva os dados.

## Contas locais

| Papel | E-mail | Senha |
|---|---|---|
| Admin | admin@balcao.dev | Admin@123 |
| Atendente | agente@balcao.dev | Agente@123 |
| Cliente | cliente@balcao.dev | Cliente@123 |

## Fronteiras

- HTTP chama serviços. Nunca importe Prisma ou repositórios em api/src/http/.
- Serviços não dependem de Express, Multer ou HTTP, nem em tipos.
- Instancie PrismaClient em api/src/repositories/ e importe OpenAI em api/src/integrations/.
- Leia o ambiente em api/src/config/ ou web/src/config/.
- Front não importa a API. Prefira caminhos relativos pelo proxy da cópia.
- Evite ciclos, arquivos, exports e dependências sem uso. Não suprima diagnósticos.
- Preserve contas, contrato HTTP, modo fake e worker separado.

[Execução e gates](README.md) · [Lint](eslint.config.mjs) · [Incidentes](docs/incidentes.md) · [Hook](.githooks/pre-commit)
