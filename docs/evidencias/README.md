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
