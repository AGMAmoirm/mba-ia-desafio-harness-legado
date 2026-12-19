# Incidentes de implementação

Os casos abaixo ocorreram nas execuções do Codex sobre o Balcão. Os hashes identificam correções, não a introdução das falhas.

## 1 · Porta reservada na máquina do agente

Usei a publicação de PostgreSQL em 5432 ao ensaiar o legado. O Docker recusou o bind em 127.0.0.1. A API só precisa alcançar o banco pela rede interna. O Compose em `c1bec4a` deixou o banco sem porta publicada e delegou as portas de API e web ao Docker. Assim a inicialização não precisa encerrar processos alheios.

## 2 · Caixa-preta antes da prontidão

Iniciei a suíte após uma espera fixa de cinco segundos. Recebi ECONNREFUSED e 24 dos 51 testes falharam. A mesma suíte passou integralmente depois que a API respondeu. Em `c1bec4a`, a saúde do banco condiciona a API e a do front atravessa o proxy até /api/health. A subida aguarda o Compose com limite de tempo e só termina após a seed.

## 3 · O log do Vitest não era JSON

A primeira versão de G3 interpretava stdout como JSON. O Vitest escrevia uma mensagem de relatório e a conversão falhou mesmo com testes válidos. Em `6236a2a` passei um arquivo de saída ao Vitest e li nele os resultados por suíte. A ausência de relatório continua bloqueando o gate.

## 4 · Resolução de tipos no diretório errado

Meu primeiro programa TypeScript resolveu vite/client a partir da raiz. O frontend recebeu TS2688 e três TS2339 falsos. Em `b49af82` informei o caminho absoluto de cada tsconfig ao compilador. Os quatro erros desapareceram sem alterar tipos do Vite ou excluir arquivos.

## 5 · Proxy com host interno bloqueado

A primeira sondagem do front recebeu a resposta do Vite que recusava o host web. Em `29de3b3`, autorizei o nome do serviço no Vite. A verificação de `c1bec4a` exige resposta HTTP bem-sucedida pelo próprio proxy, de modo que o erro não passa como ambiente pronto.
