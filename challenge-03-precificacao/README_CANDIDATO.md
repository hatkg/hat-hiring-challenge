# README — Motor de Precificação de Propostas

> Challenge 03 · HAT Thinking — Professional Services Pricing Engine
>
> Stack: **Node.js 20 + TypeScript (strict) + Fastify + Prisma + SQLite + Vitest**.
> Arquitetura: DDD com Value Objects, Entidades, Domain Services e Use Cases.

---

## 1. Como rodar

A monorepo tem quatro serviços na raiz:

```
challenge-03-precificacao/
├── api/                    # Node + Fastify + Prisma (backend DDD)
├── web/                    # React + Vite (frontend)
├── worker-email/           # Go consumer RabbitMQ → Resend (alerta desconto >30%)
├── docker-compose.yml      # orquestra api + web + rabbitmq + worker
├── CHALLENGE.md            # briefing original
├── ARQUITETURA.md          # mapa arquivo-a-arquivo do projeto
└── README_CANDIDATO.md     # este arquivo
```

### 1.1 Docker (caminho mais rápido)

```bash
docker compose up --build
```

Isso sobe:

- **API** em `http://localhost:3000` — Swagger em `/docs`.
- **Web** em `http://localhost:5174` — React servido por nginx.
- **RabbitMQ** em `amqp://localhost:5672` — UI em `http://localhost:15672` (`guest/guest`).
- **Worker de email** (Go) — health em `http://localhost:43871/healthz`.

Dados do SQLite ficam num volume Docker (`sqlite-data`). As migrações (`prisma migrate deploy`) rodam automaticamente no start do container da API.

> **Por que a porta 5174 e não 5173?** 5173 é a porta default do Vite. Deixei 5174 no compose para não conflitar caso você já tenha algum `npm run dev` rodando em outro projeto. Se quiser usar 5173, edite `docker-compose.yml`.

**Envs opcionais** para o worker enviar email de verdade (caso contrário ele consome mas não dispara):

```bash
RESEND_API_KEY=re_xxx
FROM_EMAIL="Pricing Alerts <alerts@seu-dominio.com>"
ALERT_EMAIL=cfo@empresa.com
```

**Popular o banco com dados realistas (opcional):**

```bash
docker compose exec api npm run prisma:seed:prod
```

### 1.2 Rodando local (sem Docker)

Precisa de dois terminais.

**Terminal 1 — API:**

```bash
cd api
npm install
npx prisma migrate dev --name init      # cria api/prisma/dev.db
npm run prisma:seed                     # popula propostas realistas
npm run dev                             # servidor em :3000
```

**Terminal 2 — Web:**

```bash
cd web
npm install
cp .env.example .env                    # VITE_API_URL=http://localhost:3000
npm run dev                             # servidor Vite em :5173
```

### 1.3 Endpoints da API

- `GET  /health`
- `GET  /docs` — Swagger UI gerado pelo Fastify
- `GET  /price-table`
- `POST /proposals`
- `GET  /proposals` · filtros: `status`, `clientName`, `startDate`, `endDate`
- `GET  /proposals/:id`
- `POST /proposals/:id/apply-discount`

### 1.4 Testes

```bash
cd api
npm test                 # 43 testes — rodam em < 1s
npm run test:coverage    # cobertura 95.79% de linhas
npm run lint             # ESLint strict, zero warnings
```

### 1.5 Frontend

Páginas disponíveis:

- `/` — listagem de propostas com filtros (status + cliente).
- `/new` — formulário dinâmico para criar proposta (adiciona/remove profissionais).
- `/proposals/:id` — detalhe da proposta com breakdown, histórico de aprovações e formulário para aplicar desconto.
- `/price-table` — tabela de preços vigente (vinda direto de `GET /price-table`).

O backend registra `@fastify/cors` em `api/src/infra/http/app.ts` — sem isso o navegador bloqueia as chamadas que vêm do frontend.

**Stack do frontend** (bem simples de propósito, só pra você entender):

- **Vite** — bundler dev rápido, HMR instantâneo.
- **React 18 + TypeScript** — tipagem compartilhada com os contratos da API (`web/src/api/types.ts`).
- **React Router v6** — rotas client-side.
- **`fetch` nativo** — sem Axios, sem React Query. Um wrapper `api` em `web/src/api/client.ts` que lança `ApiException` quando o status não é 2xx.

**Estrutura:**

```
web/
├── index.html
├── src/
│   ├── main.tsx              → bootstrap React + Router
│   ├── App.tsx               → topbar + <Routes>
│   ├── styles.css            → CSS puro, dark mode simples
│   ├── api/
│   │   ├── types.ts          → espelha os DTOs da API
│   │   └── client.ts         → wrapper tipado de fetch
│   ├── components/
│   │   ├── StatusBadge.tsx   → pílula colorida por status
│   │   └── Money.tsx         → formata BRL via Intl
│   └── pages/
│       ├── ProposalListPage.tsx    → lista + filtros
│       ├── CreateProposalPage.tsx  → form dinâmico
│       ├── ProposalDetailPage.tsx  → detalhe + aplicar desconto
│       └── PriceTablePage.tsx
```

**O que o frontend ensina:**

- Como converter o erro do domínio (`{ error, message }`) em feedback para o usuário — ver `CreateProposalPage.tsx` quando a API devolve `EMPTY_PROPOSAL` ou `DISCOUNT_EXCEEDED`.
- Como os tipos da API (`Proposal`, `ApproverLevel` etc.) são duplicados minimamente no frontend para manter o tipagem ponta-a-ponta sem acoplar os projetos.
- O formulário de desconto lê `LIMITS[approverLevel]` no próprio frontend — útil para UX (mostrar "até 15%") — mas a **validação real** (cascata acumulada) mora no backend. O frontend nunca é a fonte da verdade da regra.

---

## 2. Estrutura de pastas

```
api/src/
├── domain/              → REGRAS DE NEGÓCIO PURAS (sem I/O)
│   ├── entities/        → Proposal (agregado), Professional, Approval
│   ├── value-objects/   → Money, Margin, AccumulatedDiscount
│   ├── enums/           → Seniority, ProposalStatus+Event, ApproverLevel
│   ├── errors/          → DomainError + filhos (InsufficientMargin, DiscountExceeded, …)
│   ├── repositories/    → INTERFACES (IProposalRepository, IApprovalRepository)
│   ├── services/        → PricingService, DiscountService, StateMachine, PriceTable
│   ├── factories/       → ProposalFactory (única forma de instanciar Proposal)
│   └── events/          → DomainEvent, HighDiscountAppliedEvent, IDomainEventPublisher
│
├── application/         → ORQUESTRAÇÃO
│   ├── use-cases/       → CreateProposal, GetProposal, ListProposals, ApplyDiscount, GetPriceTable
│   └── dtos.ts          → DTOs de entrada/saída + conversor `toProposalResponseDTO`
│
├── infra/               → IMPLEMENTAÇÕES CONCRETAS (I/O)
│   ├── database/        → prisma client singleton + seed
│   ├── repositories/    → PrismaProposalRepository, PrismaApprovalRepository
│   ├── messaging/       → RabbitMqEventPublisher, NoopEventPublisher
│   └── http/            → server.ts (listen), app.ts (buildApp), container.ts (DI), routes, schemas, errorMapper
│
├── shared/              → Either<L, R>
└── tests/               → unit + integration + helpers/builders
```

**Refactor do bootstrap HTTP:** `server.ts` só contém `listen()`. `app.ts` monta Fastify + plugins + rotas via `buildApp(options?)`. `container.ts` é a factory de DI — recebe overrides opcionais (`prisma`, `priceTable`, `minimumMargin`, `eventPublisher`) e devolve as dependências prontas. Testes de integração usam `buildApp({ eventPublisher: new NoopEventPublisher() })` sem subir broker.

### Regra de ouro da arquitetura

| Camada | O que pode / não pode |
|---|---|
| `domain/` | **não importa** Prisma, Fastify, `fs`, `http`. Só tipos e domínio. |
| `application/` | importa `domain/`. **Nunca** importa Prisma. Depende só de interfaces de repositório. |
| `infra/` | implementa interfaces do domínio. Pode importar qualquer coisa. |

Isso é o que torna o núcleo testável sem subir banco — os repos são substituídos por `InMemoryProposalRepo` nos testes unitários.

---

## 3. Fluxo de estados de uma proposta

A proposta é uma **máquina de estados** pequena:

```
          APPROVE                CANCEL
PENDING ───────────▶ APPROVED ──────────▶ CANCELLED
   │                                     
   │ REJECT                              
   ▼                                     
REJECTED ─── REEDIT ───▶ PENDING          
```

- O **status inicial** é calculado automaticamente pela `Margin` (Value Object). A regra não mora num serviço — mora no próprio valor, porque classificar a margem é lógica que pertence à margem.
- `Proposal.transition(event)` é o único caminho para mudar o estado. Se a transição não existe em `STATE_TRANSITIONS`, retorna `Left<InvalidTransitionError>`.
- O construtor de `Proposal` é **privado**. Só a `ProposalFactory` cria novas instâncias, e `Proposal.restore(...)` reidrata do banco. Isso garante que **não existe jeito de construir uma Proposal em estado inválido**.

### Classificação automática de margem

Configurável via `MINIMUM_MARGIN_PCT` (padrão 40).

| Margem Bruta | Status automático |
|---|---|
| < 40% | `REJECTED` |
| 40% – 45% | `PENDING` (com alerta) |
| > 45% | `APPROVED` |

O teste **`classifies margin exactly at 40% as PENDING`** prova o edge case do contrato.

---

## 4. Desconto em Cascata

> Desconto total acumulado ≤ limite do aprovador atual.

Implementado em **três camadas**, cada uma com uma responsabilidade:

1. **`AccumulatedDiscount` (Value Object)** — soma o histórico e valida contra `DISCOUNT_LIMITS[level]`. Retorna `Either<DiscountExceededError, number>`. Essa lógica **não tem nenhuma dependência de entidade** — é sobre o valor "desconto acumulado" em si.

2. **`DiscountService` (Domain Service)** — verifica se a `Proposal` pode receber desconto (`canReceiveDiscount()` bloqueia `APPROVED`/`CANCELLED`), chama o Value Object e monta a `Approval` com o snapshot imutável.

3. **`ApplyDiscountUseCase` (Application)** — busca a proposta, chama o service, persiste a approval (append-only), atualiza a proposta, retorna DTO. Zero `if` de regra de negócio — só orquestração.

Cenário:

| Passo | Aprovador | Delta | Acumulado | Limite do aprovador | Resultado |
|---|---|---|---|---|---|
| 1 | SALES_EXEC | 5% | 5% | 5% | ✅ |
| 2 | COMMERCIAL_MANAGER | 8% | 13% | 15% | ✅ |
| 2′ | COMMERCIAL_MANAGER | 12% | 17% | 15% | ❌ bloqueado |

Cada `Approval` salva no banco é **append-only** — nunca há `UPDATE`. O campo `accumulatedDiscount` é um **snapshot** tirado no momento da aprovação. Se no futuro as regras mudarem, o histórico antigo continua contando a verdade do momento da decisão.

---

## 5. Decisões de design importantes

### 5.1 Por que `Money` em centavos inteiros em vez de `float`

JavaScript usa IEEE 754. Na prática:

```js
155.00 * 100 // 15499.999999999998
```

Sem `Math.round`, um SENIOR a 100h calcularia `R$ 15.499,99` em vez de `R$ 15.500,00`. Acumulado numa proposta com 10 profissionais, o erro pode deslocar a margem bruta o suficiente para trocar o status (`APPROVED` → `PENDING`, por exemplo).

Solução: `Money` armazena **centavos inteiros**. `Math.round(value * 100)` na entrada, `/ 100` só na saída para o DTO. `toFloat()` nunca é chamado dentro da lógica de domínio — só em `toProposalResponseDTO`.

### 5.2 Por que `Either<L, R>` em vez de `throw`

- `throw` não aparece na assinatura da função. Você precisa ler o corpo inteiro para saber o que pode dar errado.
- `Either` força o caller a tratar explicitamente o erro via `isLeft()/isRight()`.
- O erro fica tipado: `Either<DiscountExceededError, Approval>` já diz o que pode falhar e como.

A regra da casa: **na camada de domínio, nada de `throw`**. O `throw` é permitido só em bootstrap do servidor e em falhas inesperadas de infra (ex.: banco fora do ar). As rotas HTTP convertem `Left<DomainError>` em JSON de erro via `errorMapper.ts`.

### 5.3 Onde mora cada regra (hierarquia DDD)

| Camada | Responsabilidade | Exemplo neste projeto |
|---|---|---|
| **Value Object** | lógica ligada a um valor (sem identidade) | `Margin.status` classifica, `Money` opera em centavos, `AccumulatedDiscount` valida cascata |
| **Entity** | proteger invariantes ao longo do tempo (tem identidade) | `Proposal.transition()` valida transições; `Proposal.canReceiveDiscount()` guarda o status |
| **Domain Service** | lógica que envolve múltiplas entidades | `PricingService` agrega N profissionais; `DiscountService` combina Proposal + histórico |
| **Use Case** | sequência, persistência, conversão para DTO | `CreateProposalUseCase` — zero `if` de regra |

**Sinal de alerta:** se um Use Case tem mais que um `if` que não seja desempacotamento de Either, alguma regra escapou para o lugar errado.

### 5.4 Repositório: interface no domínio, Prisma na infra

O domínio declara `IProposalRepository`. A infra implementa `PrismaProposalRepository`. Resultado:

- O domínio **nunca importa `@prisma/client`**.
- Nos testes unitários, substituímos o Prisma por um `Map` em memória (`InMemoryProposalRepo`).
- Trocar SQLite por PostgreSQL não toca o domínio.

### 5.5 `Approval` é append-only

O banco tem operação `create` mas **nunca** `update` na tabela `Approval`. O histórico é imutável. Isso é um **invariante de domínio**, garantido no `PrismaApprovalRepository.save()` (sem método `update`).

---

## 6. Contratos de API (resumo)

### POST /proposals

```json
{
  "clientName": "Itaú Unibanco",
  "description": "Core banking modernization",
  "startDate": "2025-02-01",
  "endDate": "2025-05-31",
  "professionals": [
    { "name": "Ana Souza",    "seniority": "SENIOR", "estimatedHours": 320 },
    { "name": "Bruno Lima",   "seniority": "PLENO",  "estimatedHours": 480 },
    { "name": "Carla Mendes", "seniority": "JUNIOR", "estimatedHours": 200 }
  ]
}
```

→ `201 Created` com a proposta completa (status calculado automaticamente a partir da margem).

### POST /proposals/:id/apply-discount

```json
{ "approverLevel": "COMMERCIAL_MANAGER", "approverName": "Carlos", "discount": 8 }
```

- `200 OK` → proposta com `approvals[]` atualizado.
- `409 Conflict` → proposta não pode receber desconto (status `APPROVED`/`CANCELLED`).
- `422 Unprocessable` → desconto acumulado ultrapassa o limite do aprovador. A mensagem diz exatamente quanto foi solicitado, quanto já havia e qual é o limite.

### GET /proposals?status=&clientName=&startDate=&endDate=

Filtros opcionais. No banco há um índice composto `(status, clientName, startDate)` para responder a essa query sem full scan em bases grandes (ver P1 abaixo).

### GET /price-table

Tabela vigente por senioridade com `costPerHour`, `sellPerHour` e `targetMarginPct` calculada.

---

## 7. Testes

- **43 testes** rodando em < 1s.
- Cobertura: **95.79% de linhas** (config em `vitest.config.ts`).
- Os edge cases obrigatórios estão em:
  - `api/src/tests/unit/Margin.test.ts` → margem exatamente em 40% (PENDING).
  - `api/src/tests/unit/AccumulatedDiscount.test.ts` → desconto cascata 5 + 12 = 17 bloqueado.
  - `api/src/tests/unit/PricingService.test.ts` → zero horas alocadas rejeita.
  - `api/src/tests/unit/ApplyDiscount.test.ts` → evento `HighDiscountAppliedEvent` só emite ao cruzar 30%.
- Testes unitários usam **`InMemoryProposalRepo`** e **`InMemoryEventPublisher`** — não sobem banco nem broker.
- Teste de integração (`proposals.routes.test.ts`) usa `app.inject()` do Fastify contra repos em memória e `NoopEventPublisher` — valida status codes e payload sem Prisma nem RabbitMQ.

---

## 8. Eventos de domínio — alerta de desconto >30%

O challenge pergunta (P4 da defesa): *"CEO pediu que descontos acima de 30% enviem email ao CFO. Onde você colocaria essa lógica?"*

Implementei end-to-end, não só descrevi.

### Fluxo

```
ApplyDiscountUseCase
  ├─ previousAccumulated = AccumulatedDiscount.fromHistory(approvals)
  ├─ DiscountService.apply(...) → Approval
  ├─ approvalRepo.save (append-only)
  ├─ proposalRepo.update
  └─ if (HighDiscountAppliedEvent.shouldEmit(prev, next))
        publisher.publish(new HighDiscountAppliedEvent(approval, prev))
             ↓
        queue "pricing.high-discount.applied" (durable, persistent)
             ↓
        worker-email (Go) consome → renderiza template → Resend → email
```

### Regra de emissão

`previousAccumulated ≤ 30 && newAccumulated > 30` — só no **cruzamento**. Aplicações subsequentes com acumulado já acima de 30% **não** reemitem. Evita spam.

### Peças

| Camada | Arquivo | O que faz |
|---|---|---|
| Domínio | `domain/events/HighDiscountAppliedEvent.ts` | Evento + `shouldEmit()` estático |
| Domínio | `domain/events/IDomainEventPublisher.ts` | Porta `publish(event)` |
| Aplicação | `application/use-cases/ApplyDiscount.ts` | Decide quando emitir, chama publisher |
| Infra | `infra/messaging/RabbitMqEventPublisher.ts` | Conexão lazy, `sendToQueue` persistent, falha loga e continua |
| Infra | `infra/messaging/NoopEventPublisher.ts` | Default sem broker (dev/testes) |
| Worker | `worker-email/` | Go consumer, Resend sender, retry queue com `attempt+1` |

### Por que event-driven e não call síncrono

- **SRP**: pricing não conhece email, template, SMTP. Adapter na infra traduz.
- **Isolamento de falha**: Rabbit fora do ar → publisher loga, approval já persistido.
- **Extensibilidade**: novo canal (Slack, Teams, webhook) = novo consumer. Zero mudança no pricing.

### Limitação conhecida

Publicação **não é transacional** com `approvalRepo.save`. Se Rabbit cair entre o commit do DB e o `publish`, o email é perdido.

Solução para prod: **outbox pattern** — persistir o evento em tabela `outbox` na mesma transação do approval; worker separado lê e publica. Garantia at-least-once + consumer idempotente via `approvalId`.

---

