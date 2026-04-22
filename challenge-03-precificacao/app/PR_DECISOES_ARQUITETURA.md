# PR_DECISOES_ARQUITETURA

Texto sugerido para a seção `## Decisões de Arquitetura` do Pull Request.

## Decisões de Arquitetura

- Optei por implementar o desafio em `TypeScript` com `Fastify`, `PostgreSQL` e `MikroORM`, mantendo a base Python original intacta e isolando a nova aplicação em `challenge-03-precificacao/app/`. Como a stack base do desafio era sugestão, priorizei uma stack que eu consiga defender com clareza em code review e system design.

- Estruturei a solução com forte separação entre `domain`, `application`, `infrastructure` e `interfaces/http`, seguindo uma leitura prática de Arquitetura Hexagonal, DDD e SOLID. As rotas fazem o papel de adapter HTTP, os casos de uso orquestram as operações e o agregado `Proposal` concentra as invariantes de domínio, especialmente as regras de margem, transição de status e desconto em cascata.

- Os casos de uso retornam `Either<AppError, Resultado>` para tratar erros esperados como dados. Isso tornou o fluxo de falhas mais explícito, reduziu dependência de exceções para controle de fluxo e simplificou a tradução para respostas HTTP consistentes.

- Para valores monetários e percentuais usei `decimal.js`, encapsulado em `Money` e `Percentage`, evitando problemas clássicos de `float`/`number` binário em cálculos de margem e desconto. Essa escolha é especialmente importante nos thresholds do desafio, como `40%` e `45%`, onde diferenças pequenas de arredondamento mudam o status da proposta.

- A API externa foi mantida em português para aderir ao contrato do enunciado, enquanto a modelagem interna usa nomenclatura em inglês quando isso melhora a expressividade do código. Essa separação reduz atrito para quem consome a API sem sacrificar legibilidade interna.

- A validação foi organizada em camadas sem dependências extras como `zod` ou `joi`: schemas JSON do Fastify para estrutura e tipos, normalização de entrada na borda HTTP, validações de caso de uso e invariantes no domínio. Isso manteve o projeto enxuto e, ao mesmo tempo, evitou que dados inválidos chegassem cedo demais à regra de negócio.

- Os alertas da proposta deixaram de ser strings soltas no domínio e passaram a ser modelados como códigos tipados, como `LOW_MARGIN_REQUIRES_APPROVAL`. A conversão para mensagens legíveis acontece apenas no presenter HTTP. Isso reduz fragilidade por typo, evita usar texto como identidade de regra e facilita evolução futura do fluxo de alertas.

- Usei `bun` como package manager, runner de testes e runtime principal da aplicação. Isso simplificou o setup local, reduziu dependências de tooling para testes e deixou o fluxo de desenvolvimento mais rápido. A única exceção é a CLI do `MikroORM`, que ficou com `node --import tsx` para estabilizar o carregamento da configuração TypeScript no Windows.

- A persistência já nasce com migrations e seed da tabela de preços. Isso deixa a solução mais próxima de um cenário real de evolução controlada de schema, melhora reprodutibilidade e fortalece a defesa técnica sobre versionamento de banco.

- A persistência do agregado `Proposal` foi refinada ao longo da implementação. Em vez de manter uma estratégia manual de apagar e recriar todo o estado associado da proposta a cada atualização, o repositório passou a carregar a entidade existente, sincronizar campos escalares, fazer diff das coleções por `id` e deixar o `MikroORM` persistir o estado final com `flush`. Isso tornou o comportamento mais aderente ao conceito de agregado e reduziu fragilidade no fluxo de reaplicação de desconto.

- Como o fluxo de aprovação e desconto é sensível a consistência, tratei concorrência no agregado `Proposal` com lock pessimista e versionamento. O repositório carrega a proposta com `PESSIMISTIC_WRITE`, compara a versão esperada da operação com a versão atual do banco e rejeita estado obsoleto com `ConflictError`. Para esse domínio, considerei essa abordagem melhor que um modelo puramente otimista, porque a frequência esperada de disputa é baixa e o custo de inconsistência é alto.

- O campo `alerts` exigiu uma evolução explícita de schema e recebeu uma migration adicional para alinhar o armazenamento com o comportamento real da aplicação. Isso reforçou a importância de versionar o banco desde o início e evitou tratar persistência de alerta com soluções ad hoc fora da trilha de migrations.

- O endpoint `GET /propostas` foi evoluído para suportar paginação e ordenação explícita, com metadados de paginação no payload de resposta. Isso melhora previsibilidade do contrato, prepara a API para crescimento de volume e fortalece a defesa sobre escalabilidade e query planning.

- Em observabilidade, ativei logging estruturado na camada HTTP, incluindo `request_id`, início e fim de request, status final e detalhes de erro no presenter. Além disso, as respostas de falha agora retornam `request_id`, o que ajuda rastreamento e depuração sem acoplar o domínio a preocupações operacionais.

- Implementei e validei o “pulo do gato” do desafio: desconto em cascata com limite acumulado por nível hierárquico e histórico de aprovações com nome, nível, percentual aplicado e timestamp. Esse foi tratado como regra de domínio e testado tanto no caminho feliz quanto nas rejeições por excesso de desconto.

- Os testes cobrem os edge cases obrigatórios do desafio e também cenários adicionais de borda na camada HTTP, como UUID inválido, textos em branco, paginação da listagem, ordenação explícita, conflito de versão em operação concorrente e intervalos de data inconsistentes. A intenção foi demonstrar não só o caminho feliz, mas também preocupação com robustez de contrato, previsibilidade de erro, consistência e comportamento operacional da API.
