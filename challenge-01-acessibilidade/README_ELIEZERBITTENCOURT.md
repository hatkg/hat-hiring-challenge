# Challenge 01 — Painel de Transparência Pública

API REST para consulta, filtragem e análise de gastos públicos federais, com foco em **acessibilidade de dados**, **performance** e **facilidade de uso**.

---

## Objetivo

Permitir que analistas, ONGs e jornalistas consigam:

* Consultar gastos públicos de forma simples
* Filtrar dados por múltiplos critérios
* Obter agregações sem precisar processar grandes volumes localmente

---

## Arquitetura

O projeto segue uma separação clara de responsabilidades:

```
src/
├── api/         # Camada HTTP (FastAPI)
├── domain/      # Regras de negócio
├── infra/       # Banco, cache e seed
└── tests/       # Testes automatizados
```

### Decisões de design

* **FastAPI** → alta produtividade + OpenAPI automático
* **SQLModel** → simplicidade + tipagem forte
* **SQLite** → leve, ideal para protótipo
* **Cache em memória (TTL)** → redução de custo computacional
* **Arquitetura em camadas** → separação clara (API ≠ regra ≠ infra)

---

## Como rodar o projeto

### 1. Clonar o repositório

```bash
git clone <repo-url>
cd challenge-01-acessibilidade
```

---

### 2. Criar ambiente virtual

```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
venv\Scripts\activate     # Windows
```

---

### 3. Instalar dependências

```bash
pip install -r requirements.txt
```

---

### 4. Rodar a aplicação

```bash
uvicorn main:app --reload
```

---

### 5. Acessar documentação

```
http://localhost:8000/docs
```

---

## Popular o banco (seed)

```bash
python -m src.infra.seed
```

* Gera **500 registros fictícios realistas**
* Distribuição por órgãos, categorias e datas

---

## Endpoints principais

### GET `/gastos`

Consulta com filtros opcionais:

* `orgao`
* `categoria`
* `ano`
* `mes`
* `valor_min`
* `valor_max`

Paginação obrigatória:

* `page`
* `page_size` (máx 100)

---

### GET `/gastos/{id}`

Retorna detalhe de um gasto específico.

---

### GET `/orgaos`

Lista órgãos disponíveis (com paginação).

---

### GET `/resumo`

Retorna:

* Total gasto por categoria
* Top 5 maiores despesas

---

## Cache no endpoint `/resumo`

### Estratégia adotada

* Cache em memória com TTL de **60 segundos**
* Chave baseada na combinação de filtros
* Implementado com `cachetools.TTLCache`

### Comportamento

* Primeira requisição → consulta o banco (**MISS**)
* Requisições subsequentes (mesmos filtros) → cache (**HIT**)

### Header de resposta

```
X-Cache: HIT
X-Cache: MISS
```

### Benefício

Reduz drasticamente o custo de queries agregadas em cenários de alto volume.

---

## Testes

Executar:

```bash
pytest --cov=src
```

### Cobertura de Testes

A suíte de testes cobre os principais cenários funcionais e regras de negócio da API:

* Filtro sem parâmetros (retorno completo)
* Filtros combinados (ex: órgão + categoria)
* Página inexistente (tratamento de erro 404)
* Validação de entrada (`valor_min > valor_max`)
* Comportamento de cache no endpoint `/resumo` (HIT/MISS)
* Listagem de órgãos com paginação (`/orgaos`)

---

## Considerações de performance

* Uso de **índices** nos campos filtráveis
* Agregações feitas no banco (`GROUP BY`)
* Paginação com `LIMIT/OFFSET`
* Cache para evitar recomputação de queries pesadas

---

## Limitações e melhorias futuras

* Cache em memória → ideal substituir por Redis em produção
* SQLite → substituir por PostgreSQL em escala real
* Sem autenticação → poderia ser adicionada (JWT)
* Sem invalidação ativa de cache

---

## Conclusão

A solução foi projetada para:

* Ser simples de usar (API clara e documentada)
* Ser eficiente (cache + queries otimizadas)
* Ser testável (alta cobertura e isolamento)
* Simular desafios reais de APIs públicas

---

## Autor

Desenvolvido como solução para desafio técnico focado em **acessibilidade de dados públicos**.
