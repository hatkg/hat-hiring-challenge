# 🧠 Desafio Backend - API de Gastos Públicos

Este projeto foi desenvolvido como parte de um desafio técnico com o objetivo de construir uma API para consulta e análise de gastos públicos.

---

## 🚀 Tecnologias utilizadas

- Python 3.14
- FastAPI
- SQLModel
- SQLite
- Pytest
- Uvicorn

---

## ▶️ Como executar o projeto

### 1. Clone o repositório

```bash
git clone https://github.com/afbeah/hat-hiring-challenge.git
cd challenge-01-acessibilidade
```
### 2. Instale as dependências

```bash
pip install -r requirements.txt
```
### 3. Execute a aplicação

```bash
python -m uvicorn main:app --reload
```

A API estará disponível em:http://127.0.0.1:8000/docs

---

## 🧪 Como rodar os testes

```bash
python -m pytest
```

- Cobertura atual: 84%

## 📌 Funcionalidades implementadas

### 🔎 Listagem de gastos (GET /gastos)
 - Filtros suportados:
   - órgão
   - categoria
   - ano
   - mês
   - valor mínimo e máximo

- Paginação:
   - page
   - page_size

### 📄 Detalhamento de gasto (GET /gastos/{id})
- Retorna os dados completos de um gasto específico
- Retorna 404 caso não encontrado

### 📊 Resumo de gastos (GET /gastos/resumo)
- Total por categoria
- Top 5 maiores despesas
- Suporte aos mesmos filtros da listagem

### ⚡ Cache em memória
- Implementado para o endpoint /gastos/resumo
- Chave baseada nos parâmetros de filtro
- Header de resposta:
   - X-Cache: MISS
   - X-Cache: HIT

## 🧠 Decisões técnicas

### 📌 Uso do SQLModel

Escolhido por combinar:
 - tipagem forte
 - integração com SQLAlchemy
 - simplicidade na modelagem

## 📌 Filtros dinâmicos

Os filtros são aplicados diretamente na query sempre que possível, evitando processamento desnecessário em memória.
O filtro por mês é aplicado em memória devido à limitação de manipulação direta de datas no SQLite.

## 📌 Paginação em memória

Após aplicação dos filtros, os resultados são paginados manualmente para simplificar a implementação.

## 📌 Cache simples em memória

Foi implementado um cache básico utilizando um dicionário Python, suficiente para o escopo do desafio.

## ⚠️ Trade-offs

- O cache não possui expiração (TTL)
- Filtro por mês é feito em memória
- Banco SQLite foi utilizado por simplicidade (não persistente em memória nos testes)

## 🔮 Melhorias futuras
- Implementar TTL no cache
- Migrar para banco relacional mais robusto (PostgreSQL)
- Adicionar paginação via banco (LIMIT/OFFSET)
- Implementar testes mais avançados (edge cases)
- Adicionar autenticação

## 📦 Estrutura do projeto
src/
  api/
    routes/
  domain/
    models.py
    schemas.py
  infra/
    database.py
    cache.py
  tests/


## 👩‍💻 Autora

Beatriz França
Engenheira de Software em formação

---