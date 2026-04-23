# Challenge 01 — Painel de Transparência Pública

## Como Rodar

### Local

```bash
pip install -e ".[dev]"
uvicorn main:app --reload
```

A API estará disponível em `http://localhost:8000` e a documentação OpenAPI em `http://localhost:8000/docs`.

### Docker

```bash
docker-compose up
```

### Testes

```bash
pytest                              # Roda todos os testes com cobertura
pytest --cov=src --cov-report=html  # Gera relatório HTML
pytest -k "test_resumo"             # Roda um teste específico
```

---

## Decisões de Design

### Modelo de Dados: Duas Tabelas

Optei por normalizar `orgao` em sua própria tabela (`Orgao`) em vez de armazenar como string em `Gasto`. Motivação:

- O endpoint `/orgaos` executa `SELECT * FROM orgao` — O(n_órgãos, ~20 linhas) em vez de `SELECT DISTINCT orgao FROM gasto` — O(n_gastos, 600+ linhas).
- Filtrar por `orgao_id` (inteiro) é mais rápido que comparação de string com `ILIKE`.
- Permite adicionar campos ao órgão (`sigla`) sem duplicação.

`categoria` foi mantida como string com validação via `CategoriaEnum` no Python, evitando uma terceira tabela sem ganho real de leitura.

### Colunas `ano` e `mes` Desnormalizadas

Armazenar `ano` e `mes` como inteiros indexados além de `data_lancamento` evita `EXTRACT()` em queries de filtro, que não são indexáveis no SQLite. Pequena redundância, ganho significativo no caminho quente.

### Cache com `cachetools.TTLCache`

Escolhi `TTLCache` (60s, 256 entradas) sobre `functools.lru_cache` porque este último não suporta TTL nativamente. O cache vive como singleton no módulo `src/infra/cache.py` — uma instância por processo, sem overhead de recriação por request.

A chave de cache é uma tupla de todos os campos de `GastoFilter`. Combinações diferentes de filtros resultam em entradas independentes, limitadas por `maxsize=256` com política LRU de eviction quando cheio.

**Trade-off documentado:** o cache aceita até 60 segundos de inconsistência. Se um gasto for cancelado no sistema de origem durante esse janela, o usuário verá dados desatualizados. O header `X-Cache: HIT` sinaliza isso explicitamente na resposta.

### `GastoFilter` como Dependência FastAPI

Agrupar os 6 parâmetros de filtro em um único `GastoFilter` (via `Depends()`) em vez de parâmetros individuais por rota mantém as assinaturas limpas e reutiliza o mesmo objeto como chave de cache do `/resumo`. A validação de `valor_min > valor_max` foi movida para uma dependency function (`get_validated_filter`) que levanta `HTTPException(422)` — mais compatível com o comportamento do FastAPI para query params do que `model_validator` de Pydantic.

### Arquitetura em Camadas

```
Routes → Services → Models (SQLModel) → SQLite
           ↕
         Cache (TTLCache)
```

Routes não contêm lógica de negócio. Services não conhecem FastAPI. A injeção de sessão via `Depends(get_session)` é sobrescrita nos testes para usar SQLite em memória, sem mocks.

### Por que SQLite → PostgreSQL é uma mudança de uma linha

O engine é construído a partir de `DATABASE_URL` (variável de ambiente). Trocar o banco é mudar o valor da variável — nenhum outro código muda. Para produção com 10k req/s, as próximas mudanças seriam: (1) Postgres com pool de conexões, (2) réplica de leitura para queries de `/resumo`, (3) Redis substituindo o TTLCache em memória para cache distribuído entre instâncias.

---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/gastos` | Lista gastos com filtros e paginação |
| `GET` | `/gastos/{id}` | Detalhe de um gasto |
| `GET` | `/gastos/resumo` | Agregações com cache (X-Cache header) |
| `GET` | `/orgaos` | Lista órgãos disponíveis |
| `GET` | `/health` | Health check |
| `GET` | `/docs` | Documentação OpenAPI |

### Filtros disponíveis em `/gastos` e `/resumo`

| Parâmetro | Tipo | Exemplo |
|-----------|------|---------|
| `orgao` | string (parcial) | `?orgao=Saúde` |
| `ano` | int | `?ano=2024` |
| `mes` | int | `?mes=3` |
| `categoria` | enum | `?categoria=Investimentos` |
| `valor_min` | decimal | `?valor_min=1000.00` |
| `valor_max` | decimal | `?valor_max=500000.00` |
| `page` | int | `?page=2` |
| `page_size` | int (máx 100) | `?page_size=50` |
