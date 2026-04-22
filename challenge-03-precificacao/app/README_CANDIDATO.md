# README_CANDIDATO

## Visao Geral

Esta entrega implementa o `challenge-03-precificacao` em `TypeScript`, com `bun` como runtime principal da aplicacao, `Fastify` para HTTP, `MikroORM` para persistencia e `PostgreSQL` como banco. O projeto permanece compatível com o ecossistema `Node LTS`, mas a execucao principal da API foi alinhada ao Bun para manter a experiencia local mais simples e consistente.

Os arquivos Python originais foram preservados intactos na raiz do desafio. A nova aplicacao foi isolada em `challenge-03-precificacao/app/` para evitar colisao de stack, tooling e bootstrap.

## Como Rodar

### Local

1. Copie `.env.example` para `.env`.
2. Ajuste `DATABASE_URL` para um PostgreSQL local.
3. Instale dependencias:

```bash
bun install
```

4. Suba a API:

```bash
bun run start
```

5. Se quiser validar a configuracao do ORM ou executar migrations manualmente:

```bash
bun run mikro-orm debug
bun run db:migrate
```

### Docker

```bash
docker compose up --build
```

O `docker-compose.yml` sobe a API usando Bun, sobe o PostgreSQL e monta o diretorio da aplicacao para manter o fluxo de desenvolvimento coerente com a execucao local.

API:
- `http://localhost:3000`

OpenAPI / Swagger UI:
- `http://localhost:3000/docs`

## Comandos Uteis

```bash
bun run start
docker compose up --build
bun run lint
bun run typecheck
bun test
bun test --coverage
```

## Decisoes de Arquitetura

### 1. Troca de stack

Optei por `TypeScript + Fastify`, com Bun como runtime principal da aplicacao, porque e a stack em que tenho mais fluidez para explicar, sustentar e evoluir a solucao. Como a stack base do desafio era apenas sugestao, priorizei uma implementacao que eu consiga defender linha por linha, inclusive durante a sessao de code review e system design.

### 2. Bun como package manager, test runner e runtime da API

Usei o `bun` como package manager e como runner de testes. Isso fortalece a entrega por alguns motivos:

- reduz dependencias externas para a camada de testes
- deixa o setup mais simples que combinar Jest/Vitest + wrappers
- tem execucao rapida, o que incentiva feedback curto durante a implementacao
- manteve o projeto enxuto sem sacrificar legibilidade

Depois da migracao dos imports relativos para o formato sem extensao, tambem alinhei o runtime principal da API ao Bun. Isso evitou ficar preso a detalhes do `NodeNext` e tornou a experiencia local mais consistente com a stack escolhida.

### 3. Hexagonal + DDD + SOLID

Separei a aplicacao em quatro areas:

- `domain`: regras puras, entidades, value objects e invariantes
- `application`: casos de uso e portas
- `infrastructure`: ORM, banco, seed, config e DI
- `interfaces/http`: Fastify, schemas OpenAPI, normalizacao de entrada e traducao HTTP

Isso evita que regra de negocio fique acoplada a rota, ao ORM ou ao framework. Na pratica, as rotas exercem o papel de adapters HTTP, os casos de uso exercem o papel de application services e o agregado `Proposal` concentra as invariantes centrais do dominio.

### 4. Either monad para erro como dado

Os casos de uso retornam `Either<AppError, Resultado>`. A ideia e tratar falhas esperadas como parte do fluxo, em vez de depender de excecoes para tudo.

Beneficios:

- o caso de uso explicita sucesso e erro no tipo de retorno
- a camada HTTP so precisa traduzir `Left` para resposta padronizada
- regras de dominio continuam objetivas e previsiveis

### 4.1. Validacao em camadas sem bibliotecas adicionais

Preferi nao adicionar `zod`, `joi` ou `valibot` nesta etapa. Em vez disso, a validacao foi organizada em camadas complementares:

- schemas JSON do Fastify para estrutura, tipos, enums, UUIDs e regras basicas de entrada
- normalizacao na borda HTTP com `trim()` e saneamento de filtros opcionais
- validacoes de caso de uso para coerencia de operacao
- invariantes no dominio para garantir que regras criticas nunca sejam violadas

Exemplos cobertos nessa abordagem:

- campos obrigatorios de texto nao podem ser apenas espacos
- `horas_estimadas` precisa ser maior que zero
- `data_fim` nao pode ser anterior a `data_inicio`
- `id` invalido em rotas parametrizadas falha com `400` antes de chegar ao caso de uso

Internamente, os alertas da proposta tambem seguem a mesma filosofia de modelagem explicita: o dominio trabalha com codigos tipados de alerta, e a conversao para mensagens legiveis acontece apenas no presenter HTTP. Isso evita usar textos soltos como identidade de regra e reduz fragilidade na evolucao futura do fluxo.

Essa escolha manteve o projeto enxuto, preservou a clareza da borda HTTP e evitou duplicar responsabilidades desnecessariamente. Se o sistema crescesse em complexidade de contratos, eu consideraria introduzir uma biblioteca dedicada de parsing e validacao; neste escopo, os schemas nativos do Fastify foram suficientes.

### 4.2. Observabilidade e erros operacionais

Ativei o logger do Fastify e adicionei logs de inicio e fim de request com `request_id`, metodo, URL e status final da resposta. Nas falhas, o presenter HTTP registra o codigo do erro, os detalhes tecnicos e inclui `request_id` no payload retornado ao cliente.

Isso melhora rastreabilidade e depuracao sem acoplar regras de negocio a preocupacoes operacionais.

### 5. Decimal para dinheiro

Usei `decimal.js` encapsulado em `Money` e `Percentage`.

Motivo principal: `float`/`number` binario nao representa dinheiro de forma confiavel. Exemplo classico: `0.1 + 0.2 !== 0.3`. Em um motor de precificacao isso pode distorcer margem, valor final e regras de aprovacao em fronteiras como `40%` ou `45%`.

### 6. MikroORM + migrations desde o inicio

O projeto ja nasce com migration inicial, em vez de depender de sincronizacao implicita de schema. Isso melhora reprodutibilidade, auditoria e clareza da evolucao do banco.

Ao longo da implementacao, uma segunda migration foi adicionada para alinhar o armazenamento de `alerts` com o comportamento esperado da aplicacao. Isso reforca a escolha por migrations desde o inicio: o schema evolui de forma rastreavel, em vez de depender de ajustes manuais fora da trilha de versionamento.

Existe uma excecao tecnica deliberada: a CLI do MikroORM e inicializada com `node --import tsx` para carregar a configuracao TypeScript de forma estavel no Windows. A aplicacao HTTP continua rodando com Bun; a excecao existe apenas para estabilizar a toolchain do ORM sem sacrificar a experiencia principal de execucao da API.

### 7. @fastify/awilix para DI

Usei `@fastify/awilix` para expor container e escopo por request. Assim a camada HTTP resolve casos de uso pelo container, mantendo as dependencias explicitas e facilitando testes com doubles em memoria.

### 8. Persistencia do agregado `Proposal`

O agregado `Proposal` foi tratado como a unidade principal de consistencia. Depois de validar o comportamento em runtime com Bun, Docker e PostgreSQL, optei por uma persistencia baseada em sincronizacao do agregado carregado, em vez de manter uma estrategia manual de apagar e recriar todos os filhos a cada atualizacao.

Na versao final, o repositório:

- carrega a `ProposalEntity` existente com `professionals` e `approvals`
- sincroniza os campos escalares da proposta
- faz diff das colecoes por `id`
- atualiza filhos existentes
- remove filhos ausentes
- adiciona filhos novos
- delega ao `MikroORM` o `flush` do estado final

Essa abordagem ficou mais aderente ao conceito de agregado, reduziu fragilidade na persistencia e melhorou a previsibilidade do fluxo de desconto em cascata, especialmente nos cenarios de reprocessamento da mesma proposta.

No estado atual, o campo `alerts` e persistido como estrutura JSON e os alertas sao representados internamente por codigos tipados, como `LOW_MARGIN_REQUIRES_APPROVAL`. A mensagem final exposta na API continua amigavel para o consumidor, mas a identidade da regra deixou de depender de string literal espalhada no dominio.

### 9. Concorrencia na aprovacao de propostas

Como o fluxo de desconto e aprovacao tem baixa concorrencia esperada, mas alta sensibilidade de consistencia, optei por tratar concorrencia com lock pessimista no agregado `Proposal` durante a persistencia.

Na pratica, o repositório:

- carrega a proposta existente dentro de transacao
- aplica `PESSIMISTIC_WRITE` ao registro principal
- compara a versao esperada do agregado com a versao atual do banco
- rejeita operacoes com estado obsoleto usando `ConflictError`

Essa combinacao foi escolhida porque protege melhor um fluxo comercial sensivel do que uma abordagem puramente otimista. Em outras palavras: preferi priorizar integridade da aprovacao sobre paralelismo maximo.

## Fluxo de Estados da Proposta

Estados implementados:

- `REPROVADA`
- `PENDENTE`
- `APROVADA`

Regras:

- margem `< 40%` -> `REPROVADA`
- margem `>= 40%` e `<= 45%` -> `PENDENTE`
- margem `> 45%` -> `APROVADA`

Essa regra vive no agregado `Proposal`, no metodo `recalculateStatus`, porque e uma invariante de dominio. A API nao decide status; ela apenas delega ao dominio. Essa decisao foi importante para manter a regra acessivel tanto no fluxo de criacao quanto no fluxo de reaplicacao de desconto.

## Desconto em Cascata

O desconto acumulado fica no agregado `Proposal` e cada nova aprovacao gera um `ApprovalRecord` imutavel com:

- nome do aprovador
- nivel do aprovador
- percentual aplicado
- timestamp

Limites implementados:

- `EXECUTIVO_VENDAS` -> `5%`
- `GERENTE_COMERCIAL` -> `15%`
- `DIRETOR` -> `25%`
- `CEO` -> `40%`

A regra critica e: o total acumulado nunca pode ultrapassar o limite do aprovador atual. O caso `5% + 8% = 13%` foi validado no fluxo integrado, assim como a rejeicao de descontos que ultrapassam o limite do aprovador em exercicio.

## Contrato HTTP

Endpoints:

- `POST /propostas`
- `GET /propostas/:id`
- `GET /propostas`
- `POST /propostas/:id/aplicar-desconto`
- `GET /tabela-precos`
- `GET /health`

A API externa foi mantida em portugues para refletir o enunciado do desafio, enquanto o codigo interno usa nomes em ingles quando isso melhora a modelagem da implementacao. Isso reduz atrito para quem consome a API e, ao mesmo tempo, preserva legibilidade na modelagem interna.

### Listagem paginada

O endpoint `GET /propostas` evoluiu para suportar filtros, paginação e ordenação explicita.

Query params suportados:

- `status`
- `cliente`
- `data_inicio`
- `data_fim`
- `pagina`
- `limite`
- `ordenar_por`
- `ordem`

Campos de ordenação suportados:

- `criado_em`
- `cliente`
- `data_inicio`
- `status`

Exemplo de uso:

```text
GET /propostas?status=PENDENTE&pagina=1&limite=10&ordenar_por=cliente&ordem=asc
```

Formato da resposta:

```json
{
  "items": [],
  "paginacao": {
    "pagina": 1,
    "limite": 10,
    "total_items": 0,
    "total_paginas": 1
  },
  "ordenacao": {
    "ordenar_por": "cliente",
    "ordem": "asc"
  }
}
```

### Resposta de erro

As respostas de erro incluem `request_id` para facilitar rastreamento no log da aplicacao.

Exemplo:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "params/id must match format \"uuid\"",
    "details": null
  },
  "request_id": "req-123"
}
```

## Testes

Cobertura obtida no ambiente local com `bun test --coverage`:

- `82.71%` de funcoes
- `90.94%` de linhas

Estado atual da suite:

- `17` testes passando
- cobrindo regras de dominio, casos de uso e contratos HTTP principais
- fluxo principal validado tambem no ambiente Docker com PostgreSQL

Casos obrigatorios cobertos:

- margem exatamente em `40%`
- desconto excedendo limite do aprovador
- proposta com `zero horas alocadas`

Casos adicionais cobertos:

- desconto em cascata permitido (`5% + 8%`)
- fluxo HTTP de criacao de proposta
- listagem
- consulta da tabela de precos
- rejeicao de `UUID` invalido nas rotas parametrizadas
- rejeicao de textos em branco na borda HTTP
- rejeicao de intervalo de datas invertido em criacao e filtros
- paginação e ordenação explicita na listagem
- conflito de versao em operacao concorrente sobre a mesma proposta
- validacao do fluxo principal no ambiente Docker

## Complexidade e Indices

### GET /propostas

Com os filtros aplicados, a complexidade pratica depende do plano do banco. Sem indices, a tendencia e degradar para `O(n)`. Com indices adequados, o custo passa a depender principalmente da seletividade dos filtros e do volume efetivamente retornado.

Indices criados na migration inicial:

- `status`
- `client`
- `start_date`
- `end_date`
- indice composto `status, client, start_date, end_date`

Em uma defesa tecnica, eu tambem falaria sobre validar isso com `EXPLAIN ANALYZE`, porque indice composto so faz sentido se refletir o padrao real de consulta. Em outras palavras: o indice foi pensado com base no contrato atual da listagem, mas a validacao final deve sempre ser guiada pelo plano real do banco.

## Status da Entrega

No estado atual, a aplicacao atende os endpoints principais do desafio, sobe via Docker com PostgreSQL, executa migrations no startup, publica a documentacao OpenAPI, oferece listagem paginada com ordenação explicita, inclui `request_id` nas falhas HTTP, protege o fluxo de aprovacao com lock pessimista e cobre os cenarios obrigatorios e parte relevante dos principais edge cases pedidos no enunciado.

## Observacao sobre o payload de exemplo do enunciado

O payload de exemplo do `CHALLENGE.md` tem inconsistencias aritmeticas entre horas, custo e valor de venda. A implementacao segue estritamente a tabela de precos e os calculos com `Decimal`, mesmo quando isso difere do numero ilustrativo do enunciado.
