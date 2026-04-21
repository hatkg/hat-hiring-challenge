# Arquitetura — Motor de Precificação

Documento explica estrutura do projeto arquivo por arquivo e **o porquê** de cada decisão.

Stack: Node 20 + TypeScript strict + Fastify + Prisma + SQLite (dev) / Postgres (prod-ready). Frontend React 18 + Vite. Worker Go 1.25 consumer RabbitMQ. Tudo orquestrado por `docker compose up`.

Arquitetura: **DDD em 4 camadas** (`domain` → `application` → `infra` + `shared`). Frontend isolado em `web/`. Worker de email isolado em `worker-email/`.

---

## Raiz — `challenge-03-precificacao/`

| Arquivo / Pasta | O que faz | Por quê |
|---|---|---|
| `CHALLENGE.md` | Enunciado original do desafio | Contrato do que precisa ser entregue |
| `README_CANDIDATO.md` | Guia de execução (docker/local), endpoints, troubleshooting, decisões de design | Onboarding do avaliador |
| `ARQUITETURA.md` | Este arquivo | Mapa arquivo a arquivo do projeto |
| `docker-compose.yml` | Orquestra `api` (:3000) + `web` (:5174) + `rabbitmq` (:5672, UI :15672) + `worker-email` (:43871) | `docker compose up --build` sobe stack inteira |
| `api/` | Backend Node + Fastify + Prisma | Motor de precificação e regras de negócio |
| `web/` | Frontend React + Vite | Interface para o executivo de vendas |
| `worker-email/` | Consumer Go de eventos de domínio | Envia email de alerta quando desconto ultrapassa 30% |

---

## Backend — `api/`

### Config raiz

| Arquivo | O que faz | Por quê |
|---|---|---|
| `package.json` | Deps (Fastify, Prisma, amqplib, Vitest) + scripts (`dev`, `test`, `prisma:*`) | Manifesto do projeto |
| `tsconfig.json` | TS strict, `ES2022`, `moduleResolution: NodeNext` | Type-safety máximo, alinhado com ESM nativo |
| `tsconfig.build.json` | Extends base, exclui testes | Build de produção sem arquivos `.test.ts` |
| `vitest.config.ts` | Config de testes + cobertura (exclui infra/Prisma) | Unit tests não sobem banco — só `domain/`+`application/` entram na cobertura |
| `.eslintrc.cjs` | ESLint v8 + `typescript-eslint` + prettier | Lint strict, zero warnings |
| `.prettierrc` | Single quote, no semi, 100 cols | Estilo consistente |
| `.env` / `.env.example` | `DATABASE_URL`, `MINIMUM_MARGIN_PCT`, `PORT`, `RABBITMQ_URL`, `RABBITMQ_QUEUE` | Config externa (12-factor) |
| `Dockerfile` | Multi-stage + `prisma migrate deploy` no start | Imagem slim + migrations automáticas |
| `.dockerignore` | Exclui `node_modules`, `dist`, `coverage` | Build context leve |

### `prisma/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `schema.prisma` | Models `Proposal`, `Professional`, `Approval` + índice composto `(status, clientName, startDate)` | Índice pensado para listagem filtrada responder sem full scan em bases grandes |
| `migrations/` | Histórico de schema versionado | Deploy reproduzível |
| `dev.db` | SQLite local (gitignored) | Simples para desenvolvimento; schema compatível com Postgres para prod |

---

### `src/shared/`

Utilitários sem dependências externas ao domínio.

| Arquivo | O que faz | Por quê |
|---|---|---|
| `either.ts` | Monad `Either<L, R>` com `left()`, `right()`, `map`, `flatMap` | Erros tipados sem `throw`. Força tratamento explícito pelo caller. Domínio **nunca** usa `throw`. |

---

### `src/domain/`

**Regra de ouro**: `domain/` não importa Prisma, Fastify, `fs`, `http`. Só tipos e lógica pura.

#### `entities/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `Proposal.ts` | Raiz de agregado. Construtor privado. `transition(event)` valida mudança de status via `STATE_TRANSITIONS`. `canReceiveDiscount()`, `withApproval()`, `restore()` | Entidade guarda invariantes ao longo do tempo (tem identidade). Construtor privado garante que **não existe Proposal em estado inválido**. |
| `Professional.ts` | Snapshot de profissional alocado (nome, senioridade, horas, custo, venda calculados) | Entidade filha do agregado Proposal |
| `Approval.ts` | Registro imutável de aprovação (approverLevel, discountApplied, accumulatedDiscount, timestamp) | Event-style entity, append-only. `accumulatedDiscount` é snapshot do momento. |

#### `value-objects/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `Money.ts` | Armazena centavos inteiros. `fromFloat`, `fromCents`, `add`, `subtract`, `multiply`, `applyDiscount`. `toFloat()` só para DTO | Evita drift de IEEE 754 (`155.00 * 100 = 15499.999…`). Sem dep externa. |
| `Margin.ts` | Calcula percentual + classifica status (`REJECTED` / `PENDING` / `APPROVED`) via `get status()` | Classificação **pertence ao valor margem**, não a um serviço externo. Regra mora no VO. |
| `AccumulatedDiscount.ts` | `fromHistory()` soma aprovações. `validate()` checa se total ultrapassa limite do aprovador → retorna `Either<DiscountExceededError, number>` | Lógica de cascata isolada. Usa `Either`, sem `throw`. |

#### `enums/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `Seniority.ts` | `JUNIOR`, `PLENO`, `SENIOR`, `SPECIALIST`, `MANAGER` | Valores fechados, exaustivos em switches |
| `ProposalStatus.ts` | `APPROVED`, `PENDING`, `REJECTED`, `CANCELLED` + `ProposalEvent` (APPROVE/REJECT/REEDIT/CANCEL) | Estados + eventos de transição separados explicitamente |
| `ApproverLevel.ts` | `SALES_EXEC`, `COMMERCIAL_MANAGER`, `DIRECTOR`, `CEO` | Hierarquia de aprovação |

#### `errors/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `DomainError.ts` | Classe base com `code` + `message` | Mapeável para HTTP via `errorMapper.ts` |
| `InsufficientMarginError.ts` | Margem abaixo do mínimo | Erro específico do cálculo de precificação |
| `DiscountExceededError.ts` | Desconto acumulado > limite do aprovador | Mensagem inclui pedido, acumulado e limite para diagnóstico em prod |
| `InvalidTransitionError.ts` | Transição de estado não permitida | Retornado por `Proposal.transition()` e `DiscountService.apply()` |
| `EmptyProposalError.ts` | Proposta sem profissionais ou sem horas | Edge case obrigatório do challenge |
| `ProposalNotFoundError.ts` | ID não existe | Retornado por use cases de consulta |

#### `repositories/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `IProposalRepository.ts` | Interface `save`, `findById`, `findAll(filters)`, `update` | Inversão de dependência — domínio define contrato, infra implementa |
| `IApprovalRepository.ts` | Interface `save`, `findByProposalId`. **Sem `update`** | Invariante append-only garantido no próprio tipo |

#### `services/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `PriceTable.ts` | Exporta `DEFAULT_PRICE_TABLE` com custo/venda por senioridade | Single source of truth dos preços. Injetável no use case para permitir price tables por tenant. |
| `PricingService.ts` | `calculate(professionals, priceTable, minimumMargin)` → `Either<EmptyProposalError, PricingResult>` | Puro, sem I/O. Agrega N profissionais, calcula total, cria `Margin`. 100% testável sem mock. |
| `DiscountService.ts` | `apply(proposal, input)` → `Either<DomainError, Approval>` | Combina `Proposal` + histórico. Valida `canReceiveDiscount` + cascata. |
| `StateMachine.ts` | Mapa `STATE_TRANSITIONS: Record<Status, Partial<Record<Event, Status>>>` | Único lugar com transições válidas. Qualquer mudança é centralizada aqui. |

#### `factories/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `ProposalFactory.ts` | `create(input, pricingResult)` → `Proposal` pronta com status inicial derivado de `Margin.status` | Único caminho para criar `Proposal` nova. Construtor privado bloqueia instanciação direta. |

#### `events/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `DomainEvent.ts` | Interface base: `name`, `occurredAt`, `payload` | Contrato mínimo para qualquer evento de domínio |
| `HighDiscountAppliedEvent.ts` | Evento emitido quando acumulado cruza 30%. `shouldEmit(prev, next)` estático checa cruzamento | Regra do cruzamento evita spam — email sai uma vez, não a cada apply subsequente |
| `IDomainEventPublisher.ts` | Porta `publish(event): Promise<void>` | Domínio depende de interface, não de RabbitMQ. Testes usam in-memory. |

---

### `src/application/`

Use cases **orquestram**. Regra de casa: zero `if` de regra de negócio (só desempacotamento de `Either`). Use cases leem como parágrafo.

| Arquivo | O que faz | Por quê |
|---|---|---|
| `dtos.ts` | DTOs de entrada/saída + `toProposalResponseDTO()` (converte `Money` → número via `toFloat()`) | Única borda onde `toFloat()` acontece. Domínio nunca usa float. |
| `use-cases/CreateProposal.ts` | `PricingService.calculate` → `ProposalFactory.create` → `repo.save` → DTO | POST `/proposals` |
| `use-cases/GetProposal.ts` | `repo.findById` → DTO ou `ProposalNotFoundError` | GET `/proposals/:id` |
| `use-cases/ListProposals.ts` | `repo.findAll(filters)` → DTOs | GET `/proposals` com filtros |
| `use-cases/ApplyDiscount.ts` | `repo.findById` → `DiscountService.apply` → `approvalRepo.save` → `proposalRepo.update` → emite `HighDiscountAppliedEvent` se cruzou threshold | POST `/proposals/:id/apply-discount`. Único lugar que conecta domínio + persistência + mensageria. |
| `use-cases/GetPriceTable.ts` | Retorna tabela vigente formatada com `targetMarginPct` calculado | GET `/price-table` |

---

### `src/infra/`

Implementações concretas de I/O. Pode importar qualquer coisa.

#### `database/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `prisma.ts` | `PrismaClient` singleton exportado | Evita N conexões; reuso único via DI |
| `seed.ts` | Popula banco com clientes/profissionais brasileiros realistas | Demonstra sistema com dados plausíveis, não `test1`/`empresa XYZ` |

#### `repositories/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `PrismaProposalRepository.ts` | Implementa `IProposalRepository`. Traduz entre `Proposal` (domínio) ↔ rows do Prisma. Reidrata via `Proposal.restore()` | Adapter entre ORM e agregado. Mapeia centavos int → `Money` na volta. |
| `PrismaApprovalRepository.ts` | Implementa `IApprovalRepository`. Só `save` e `findByProposalId`. **Sem método `update`** | Garante append-only na camada de infraestrutura |

#### `http/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `server.ts` | Só `buildApp()` + `listen()` | Separação bootstrap ↔ construção da app. Testes usam `buildApp` sem listen. |
| `app.ts` | `buildApp(options)`: Fastify + CORS + Swagger + `buildContainer` + rotas + rota `/health` | Construção da app isolada. Aceita override de dependências para testes. |
| `container.ts` | Factory de DI: `buildContainer({ prisma?, priceTable?, minimumMargin?, eventPublisher? })` → use cases prontos | Wire manual explícito. Default escolhe `RabbitMqEventPublisher` se `RABBITMQ_URL` presente, senão `NoopEventPublisher`. |
| `errorMapper.ts` | Traduz `DomainError` → `{ status, body: { error, message } }` | Mapa centralizado domínio ↔ HTTP |
| `routes/proposals.routes.ts` | Handlers Fastify dos 5 endpoints. Delegam ao use case, desempacotam `Either`, respondem com status code apropriado | Zero lógica de negócio — só IO mapping |
| `schemas/proposal.schema.ts` | JSON Schema para POST/GET propostas + query filters | Validação de entrada + OpenAPI automático via `@fastify/swagger` |
| `schemas/discount.schema.ts` | JSON Schema para apply-discount | Garante payload correto antes do domínio |

#### `messaging/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `RabbitMqEventPublisher.ts` | Implementa `IDomainEventPublisher`. Conexão lazy (assertQueue durable). `sendToQueue` com mensagem persistente. Falha de publish loga e continua (não derruba approval) | Adapter concreto. Domínio não conhece `amqplib`. |
| `NoopEventPublisher.ts` | `publish()` vazio | Default quando `RABBITMQ_URL` ausente (dev sem broker) + testes |

---

### `src/tests/`

Unit tests rápidos, sem banco. Integration tests usam `app.inject()` do Fastify com repos em memória.

| Arquivo | O que testa |
|---|---|
| `helpers/builders.ts` | Builders para `ProfessionalInput`, `CreateProposalDTO`, `Approval` |
| `unit/Money.test.ts` | Centavos inteiros, `Math.round` evita IEEE 754 drift |
| `unit/Margin.test.ts` | Classificação de status. **Edge obrigatório: margem exatamente 40% = PENDING** |
| `unit/AccumulatedDiscount.test.ts` | **Edge obrigatório: 5% + 12% = 17% bloqueado para COMMERCIAL_MANAGER (limite 15%)** |
| `unit/PricingService.test.ts` | **Edge obrigatório: zero horas → `EmptyProposalError`**. Totais com múltiplas senioridades. |
| `unit/StateMachine.test.ts` | Todas transições válidas + transições inválidas retornam `Left` |
| `unit/DiscountService.test.ts` | Gera approval com snapshot acumulado. Bloqueia em status APPROVED/CANCELLED. |
| `unit/CreateProposal.test.ts` | Use case integrado com `InMemoryProposalRepo` |
| `unit/ApplyDiscount.test.ts` | Cascata append-only. **Evento emitido só no cruzamento de 30%**. NotFound. |
| `unit/Either.test.ts` | Monad contract: `map`, `flatMap`, type guards |
| `integration/proposals.routes.test.ts` | `app.inject()` contra 5 endpoints com repos em memória. Valida status codes e payload. |

Cobertura: **95.79% de linhas**, 43 testes em < 1s.

---

## Frontend — `web/`

React 18 + Vite + TypeScript + React Router. `fetch` nativo via wrapper tipado. Sem Axios, sem React Query. Dark mode simples via CSS puro.

### Raiz

| Arquivo | O que faz |
|---|---|
| `package.json` | Deps mínimas: react, react-router-dom, vite, typescript |
| `vite.config.ts` | Config do dev server + build |
| `index.html` | Shell HTML + mount point |
| `Dockerfile` | Build multi-stage (Node build → nginx serve) |
| `.env.example` | `VITE_API_URL=http://localhost:3000` |

### `src/`

| Arquivo | O que faz | Por quê |
|---|---|---|
| `main.tsx` | Bootstrap React + BrowserRouter | Entry point |
| `App.tsx` | Topbar + `<Routes>` | Layout shell |
| `styles.css` | CSS puro, dark mode simples | Sem Tailwind, mantém dep-list pequena |
| `api/types.ts` | Espelha DTOs da API (`Proposal`, `ApproverLevel`, etc.) | Tipagem end-to-end sem acoplar monorepo |
| `api/client.ts` | Wrapper de `fetch` com `ApiException` quando status não-2xx | Erros do domínio (`{ error, message }`) chegam tipados ao componente |
| `components/StatusBadge.tsx` | Pílula colorida por status | Reuso em list + detail |
| `components/Money.tsx` | Formata número em BRL via `Intl.NumberFormat` | Apresentação de dinheiro centralizada |
| `pages/ProposalListPage.tsx` | Lista + filtros (status, cliente) | Corresponde a GET `/proposals` |
| `pages/CreateProposalPage.tsx` | Form dinâmico (adiciona/remove profissionais) | POST `/proposals` com validação de erro (`EMPTY_PROPOSAL`, etc.) |
| `pages/ProposalDetailPage.tsx` | Detalhe + breakdown + histórico + form de apply-discount | GET `/proposals/:id` + POST `/apply-discount` |
| `pages/PriceTablePage.tsx` | Tabela de preços vigente | GET `/price-table` |

**Princípio:** validação real mora no backend. Frontend mostra limites (`LIMITS[approverLevel]`) apenas para UX, nunca como fonte da verdade.

---

## Worker de Email — `worker-email/`

Consumer Go isolado. Escuta eventos de desconto alto da API, renderiza template e envia email via Resend.

### Raiz

| Arquivo | O que faz | Por quê |
|---|---|---|
| `go.mod` / `go.sum` | Módulo `pricing-email-worker`. Deps: `amqp091-go`, `resend-go/v2` | Projeto Go independente |
| `Dockerfile` | Multi-stage (golang:1.25-alpine → alpine:3.20). Bin `/app/worker`. Usuário não-root. | Imagem final ~15MB |

### `cmd/worker/main.go`

Bootstrap: lê config, carrega templates, inicia consumer, expõe HTTP `/healthz`, trata SIGINT/SIGTERM para shutdown gracioso.

### `internal/config/config.go`

Carrega env vars com defaults:

| Env | Default |
|---|---|
| `AMQP_URL` | `amqp://guest:guest@localhost:5672/` |
| `QUEUE_NAME` | `pricing.high-discount.applied` |
| `RETRY_QUEUE_NAME` | `pricing.high-discount.retry` |
| `RESEND_API_KEY` | — |
| `FROM_EMAIL` | `Pricing Alerts <alerts@resend.dev>` |
| `ALERT_EMAIL` | — (obrigatório para enviar) |
| `MAX_RETRY` | `3` |
| `EMAIL_SUBJECT` | `Alerta: desconto acima de 30% aplicado` |
| `EMAIL_HTML_PATH` | `templates/high-discount.html` |
| `EMAIL_TEXT_PATH` | `templates/high-discount.txt` |
| `HTTP_PORT` | `43871` |

### `internal/consumer/rabbit_consumer.go`

- Declara `QueueName` + `RetryQueue` (durable).
- `Qos(1, 0, false)` — prefetch baixo para não sobrecarregar provedor de email.
- Consome main queue + retry queue em paralelo (select loop).
- Parse do `HighDiscountEvent`. Renderiza template HTML + texto via `text/template` substituindo `{{.ProposalID}}`, `{{.ApproverName}}`, `{{.AccumulatedDiscount}}`, etc.
- Envia via Resend. Se falhar e `attempt < maxRetry`, republica em `RetryQueue` com `attempt+1`.
- Se atingiu `maxRetry` → ACK (dead letter implícito via log).

### `internal/email/`

| Arquivo | O que faz |
|---|---|
| `sender.go` | Interface `Sender.Send(ctx, to, subject, html, text)` |
| `resend_sender.go` | Implementação via SDK `resend-go/v2` |

### `model/event.go`

Struct `HighDiscountEvent` espelha payload emitido pela API:

```go
type HighDiscountEvent struct {
  Name       string              `json:"name"`
  OccurredAt time.Time           `json:"occurredAt"`
  Payload    HighDiscountPayload `json:"payload"`
  Attempt    int                 `json:"attempt,omitempty"`
}
```

### `templates/`

| Arquivo | O que faz |
|---|---|
| `high-discount.html` | Template HTML do email (tabela com dados do evento) |
| `high-discount.txt` | Versão texto puro |

---

## Fluxo end-to-end (exemplo de apply-discount >30%)

```
1. POST /proposals/:id/apply-discount { approverLevel: DIRECTOR, discount: 10 }
   ↓
2. Fastify route → ApplyDiscountUseCase.execute
   ↓
3. proposalRepo.findById → Proposal (reidrata do Prisma)
   ↓
4. previousAccumulated = AccumulatedDiscount.fromHistory(approvals)  // ex: 25
   ↓
5. DiscountService.apply(proposal, input)
     ├─ canReceiveDiscount() ✓
     ├─ AccumulatedDiscount.validate(history, 10, DIRECTOR) → Right(35)
     └─ monta Approval { discountApplied: 10, accumulatedDiscount: 35 }
   ↓
6. approvalRepo.save(approval)  // append-only
   ↓
7. proposalRepo.update(proposal.withApproval(approval))
   ↓
8. HighDiscountAppliedEvent.shouldEmit(25, 35) → true  (cruzou 30)
   ↓
9. RabbitMqEventPublisher.publish(event)
   → queue "pricing.high-discount.applied"
   ↓
10. worker-email consome, renderiza template, envia via Resend ao ALERT_EMAIL
   ↓
11. Se Resend falhar: republica em "pricing.high-discount.retry" com attempt+1
```

Se o broker estiver fora do ar no passo 9, o publisher loga e continua. Approval já está persistido — usuário não vê erro. Limitação conhecida: publicação não é transacional com o save (ver *Gaps* no `README_CANDIDATO.md`).

---

## Regras de ouro da arquitetura

| Camada | Pode importar | Não pode |
|---|---|---|
| `domain/` | só tipos e `shared/` | Prisma, Fastify, `fs`, `http`, amqplib |
| `application/` | `domain/` + `shared/` | Prisma direto — só via `IProposalRepository` |
| `infra/` | qualquer coisa | — |
| `web/` | só tipos de `api/types.ts` | lógica de negócio |
| `worker-email/` | Go stdlib + amqp + resend | API do pricing (desacoplado via payload JSON) |

---

## Como a estrutura responde o briefing

| Requisito do CHALLENGE.md | Onde mora |
|---|---|
| 5 endpoints (`/proposals` CRUD + apply-discount + price-table) | `infra/http/routes/proposals.routes.ts` + 5 use cases em `application/use-cases/` |
| Cálculo de custo/venda/margem | `domain/services/PricingService.ts` + `value-objects/Money.ts` + `Margin.ts` |
| Desconto cascata com histórico | `value-objects/AccumulatedDiscount.ts` + `services/DiscountService.ts` + `entities/Approval.ts` (append-only) |
| Estados automáticos (APPROVED/PENDING/REJECTED) | `value-objects/Margin.ts` (`get status()`) + `services/StateMachine.ts` |
| Margem mínima configurável | env `MINIMUM_MARGIN_PCT` → `container.ts` → `CreateProposalUseCase` |
| Cobertura ≥75% | Entregue 95.79% (`vitest.config.ts` exclui infra) |
| Edge cases obrigatórios (margem 40%, desconto > limite, zero horas) | `tests/unit/Margin.test.ts`, `AccumulatedDiscount.test.ts`, `PricingService.test.ts` |
| `docker compose up` sobe stack | `docker-compose.yml` raiz orquestra 4 serviços |
| P4 do roteiro de defesa (email >30%) | Implementado end-to-end: domain event + RabbitMQ + worker Go (não só descrito) |
