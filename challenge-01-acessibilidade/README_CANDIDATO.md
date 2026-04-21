# HAT Challenge 01 — Painel de Transparência Pública

## Sobre o projeto

Este projeto implementa uma API REST para consulta de gastos públicos federais, com foco em acessibilidade de dados.

A solução permite filtrar informações por diferentes critérios (órgão, período, categoria e valores), facilitando o uso por analistas, jornalistas e organizações que não possuem infraestrutura de dados robusta.

---

## Tecnologias utilizadas

- Python 3.11
- FastAPI
- SQLModel
- SQLite
- Pytest + pytest-cov

---

## ⚙️ Como rodar o projeto

### 1. Criar ambiente virtual

```bash
python -m venv .venv
````

### 2. Ativar ambiente (Windows)

```bash
.venv\Scripts\activate
```

### 3. Instalar dependências

```bash
pip install -e .[dev]
```

### 4. Popular banco de dados

```bash
python -m src.infra.seed
```

### 5. Rodar a aplicação

```bash
uvicorn main:app --reload
```

A API estará disponível em:

```
http://127.0.0.1:8000/docs
```

---

## 📚 Endpoints principais

### `GET /gastos`

Lista gastos com filtros opcionais:

* `orgao`
* `ano`
* `mes`
* `categoria`
* `valor_min`
* `valor_max`
* paginação (`page`, `page_size`)

---

### `GET /gastos/{id}`

Retorna o detalhe de um gasto específico.

---

### `GET /orgaos`

Lista os órgãos disponíveis.

---

### `GET /gastos/resumo`

Retorna:

* total gasto por categoria
* top 5 maiores despesas

---

## ⚡ Cache no endpoint `/resumo`

Foi implementado um cache em memória com TTL de 60 segundos por combinação de filtros.

* Primeira requisição → `X-Cache: MISS`
* Requisições subsequentes → `X-Cache: HIT`

### Trade-off

A solução privilegia performance em detrimento de consistência imediata.
Durante o período de cache, alterações recentes podem não ser refletidas imediatamente.

---

## 🧪 Testes

Para rodar os testes:

```bash
pytest
```

A cobertura atual está acima de 70% (requisito do desafio), incluindo:

* filtros simples e combinados
* paginação
* validações de entrada
* endpoint de resumo
* comportamento do cache (HIT/MISS)

---

## 🏗️ Decisões de Arquitetura

### 1. Separação em camadas

A estrutura foi organizada em:

* `api`: rotas e endpoints
* `domain`: modelos e schemas
* `infra`: banco, cache e seed

Essa separação facilita manutenção, testes e evolução do projeto.

---

### 2. Uso de SQLModel

Escolhi SQLModel por integrar ORM e validação de dados, reduzindo boilerplate e mantendo o código simples.

---

### 3. Filtros aplicados em memória

Parte dos filtros foi aplicada em memória após consulta inicial.

**Motivo:**

* simplificação da implementação
* menor complexidade para o escopo do desafio

**Possível melhoria:**

* mover toda a lógica de filtro para o banco (queries otimizadas)
* uso de índices para melhor performance em grandes volumes

---

### 4. Cache em memória

Foi implementado um cache simples com TTL.

**Motivo:**

* reduzir custo de processamento em agregações
* atender ao requisito do desafio

**Possível evolução:**

* uso de Redis
* invalidação ativa de cache

---

### 5. SQLite como banco

Utilizado por simplicidade e facilidade de setup.

**Evolução esperada:**

* PostgreSQL
* replicação de leitura
* connection pooling

---

## 📈 Escalabilidade (visão futura)

Para suportar maior carga:

1. Migrar SQLite → PostgreSQL
2. Adicionar cache distribuído (Redis)
3. Criar índices nas colunas filtradas
4. Utilizar réplicas de leitura
5. Implementar paginação mais eficiente (cursor-based)

---

## 🧠 Considerações finais

A solução prioriza clareza, simplicidade e aderência aos requisitos do desafio.

Foram considerados:

* cenários de erro
* impacto de performance
* organização do código
* cobertura de testes

