# Ensaio do Balcão

Execução em 19/12/2026 com Docker Desktop sobre WSL2, Git, Node 22 e navegador Edge sem interface gráfica. A base oficial é `e515681`. O clone de ensaio partiu de `c1bec4a`. As portas abaixo documentam esta execução. Use os valores impressos no seu terminal em novas execuções.

## Duas cópias

| Verificação | Cópia A | Cópia B |
|---|---|---|
| API e frontend | 55004 e 55454 | 55003 e 55453 |
| Banco | balcao_af6e63c39cbe | balcao_332aafa50a56 |
| Anexos | a/.balcao/uploads | b/.balcao/uploads |
| Worker | mba-04-09-balcao-af6e63c39cbe-worker-1 | mba-04-09-balcao-332aafa50a56-worker-1 |
| Tempo até Financeiro / prioridade Urgente | 3,619 s | 3,502 s |
| Suíte oficial | 51 de 51 | 51 de 51 |

A segunda subida de A retornou as mesmas portas e o mesmo banco. Uma consulta aos dois bancos confirmou três contas da seed e uma ocorrência de cada chamado inicial. As oito suítes do diretório blackbox vieram de um clone separado da base, com API_URL apontando para a porta de cada instância. Na versão original, após a prontidão, o resultado também foi 51 de 51.

O navegador entrou nos dois frontends com a conta de cliente. Em A criou o chamado do enunciado e anexou evidencia.txt. O download restituiu os 14 bytes e o arquivo existia somente na pasta de A. A listagem de B não continha o chamado de A. B recebeu um segundo chamado distinto. A consulta aos bancos confirmou que cada título de teste existia apenas na cópia correspondente.

![Chamado e anexo na cópia A](copia-a.png)

![Chamado da cópia B](copia-b.png)

Depois de encerrar B, a API e o proxy de A continuaram respondendo. B voltou com API na porta 52755, front na 62534 e os dados preservados.

## Hook e gates

A configuração local aponta para .githooks. O teste preparou a violação no índice e gravou uma versão correta no diretório de trabalho sem adicioná-la. Ambos os commits foram bloqueados. Trechos dos diagnósticos obtidos:

```text
G1 api/src/services/teste-hook.ts 1 TS2322 Type 'string' is not assignable to type 'number'.
G2 api/src/services/teste-hook.ts 1:28 'sobra' is assigned a value but never used.
G11 api/src/services/prova.ts PrismaClient fora de repositories
G12 web/src/prova.ts origem local fixa
```

Os dois exemplos próprios foram aplicados simultaneamente. Além de G11 e G12, a análise identificou os arquivos sem uso. Em um ensaio adicional, nove arquivos temporários produziram 18 diagnósticos em uma única chamada. O ensaio incluiu import dinâmico de OpenAI, tipo importado de repositório, reexportação de tipo da API no front, ciclo só de tipos, acesso ao ambiente por colchetes, erro de atribuição, variável sem uso e um tipo sem consumidor em módulo usado por teste.

## Kit oficial

Executei o comando abaixo em clone descartável e limpo, primeiro com o código de c1bec4a, depois com a versão 65b9f81. As duas execuções concluíram com código 0. A linha de base passou e cada caso devolveu código 1 com o ID e o arquivo esperados. Os tempos foram extraídos dos logs do kit. Não incluem a construção inicial da imagem.

~~~sh
bash kit-gates/verificar.sh . "npm run gates"
~~~

| Caso | 1ª execução | 2ª execução |
|---|---:|---:|
| G01-a-retorno-texto | 15 s | 15 s |
| G01-b-rotulo-texto-no-front | 22 s | 19 s |
| G02-a-variavel-sem-uso | 22 s | 16 s |
| G02-b-parametro-any | 15 s | 18 s |
| G02-c-import-sem-uso | 12 s | 14 s |
| G03-teste-falhando | 12 s | 12 s |
| G04-a-prisma-na-rota | 12 s | 12 s |
| G04-b-rota-importa-repositorio | 17 s | 11 s |
| G05-a-env-na-api | 18 s | 12 s |
| G05-b-env-no-front | 12 s | 13 s |
| G06-a-servico-com-tipo-express | 14 s | 13 s |
| G06-b-servico-importa-http | 13 s | 11 s |
| G07-openai-no-servico | 13 s | 11 s |
| G08-front-importa-api | 14 s | 11 s |
| G09-a-ciclo-na-api | 14 s | 11 s |
| G09-b-ciclo-no-front | 12 s | 11 s |
| G10-a-arquivo-sem-uso | 11 s | 11 s |
| G10-b-dependencia-sem-uso | 15 s | 12 s |
| G10-c-export-sem-uso | 14 s | 13 s |

## Revisão final

O avaliador independente conferiu o histórico de incidentes, as pastas fixas, o hook e a ausência de supressões. Na sequência ampliei a cobertura de G10 para JavaScript e a de G11 para o import de PrismaClient com outro nome. Verifiquei os dois ajustes em arquivos temporários com extensões .jsx, .mjs e .cjs e com o alias ORM. Também repeti a tentativa de commit com G1 e G2 e a execução dos exemplos G11 e G12.

Na cópia principal, o navegador autenticou os três perfis e encerrou cada sessão. A opção de novo chamado apareceu somente para cliente. As estatísticas apareceram somente para admin, com as três tabelas preenchidas.
