# Challenge 01 - Decisões de Design e Como Executar

## Como Executar

### Pré-requisitos
- Python 3.11+ ou Docker
- Clonar o repositório:

   ```bash
   git clone https://github.com/hatkg/hat-hiring-challenge.git
   cd hat-hiring-challenge/challenge-01-acessibilidade
   ```

### Execução Sem Docker

#### Opcional: Crie um ambiente virtual:

```bash
python -m venv .venv

# Linux/Mac
source .venv/bin/activate

# Windows
.venv\Scripts\activate
```

1. Instale as dependências com `pip-tools`:
   ```bash
   pip install -e ".[dev]"
   ```

2. Popule o banco de dados via script customizado (insere 500 registros aleatórios utilizando a _lib_ Faker e seguindo premissas consistentes de domínios):
   ```bash
   python seed_database.py
   ```

3. Inicie a aplicação via Uvicorn em modo auto-reload:
   ```bash
   uvicorn main:app --reload
   ```

### Execução com Docker

Há um arquivo `docker-compose.yml` disponível para buildar e rodar o projeto de forma conteinerizada, usando um multi-stage build para ser otimizado e minimalista no release de infraestrutura final:

```bash
docker compose up -d
```
> ***Nota:** O `docker-compose.yml` já efetua a execução do _seed_, se necessário, via entrypoint, antes de subir a aplicação.*

### Acesso

- Documentação interativa OpenAPI: [http://localhost:8000/docs](http://localhost:8000/docs)
- Healthcheck de estado da API: [http://localhost:8000/health](http://localhost:8000/health)

---

## Como Testar

A suíte de testes cobre desde testes de validação básica até checagem de isolamento do pydantic com injeção de dependências utilizando `pytest`.

Garanta que tenha as dependências de dev instaladas:
```bash
pip install -e ".[dev]"
```

Rode todos os testes com relatório de cobertura:
```bash
pytest --cov=src --cov-report=term-missing
```

> **Cobertura Atual:** 97.38%

---

## Decisões de Design

- **Arquitetura em Camadas Bem Definidas:** O projeto foi estruturado em camadas com responsabilidades claras e fluxo unidirecional. A camada `api` concentra rotas e orquestração de dependências, `domain` define os modelos e schemas de entrada/saída, garantindo contratos consistentes, e `infra` encapsula o acesso ao banco relacional. A injeção de dependências é realizada de forma idiomática com o `Depends()` do FastAPI, favorecendo desacoplamento e testabilidade.

- **Adoção do SQLModel:** A escolha do SQLModel permite unificar validação de dados (via Pydantic) com o mapeamento ORM (baseado no SQLAlchemy), reduzindo duplicidade de definição entre schemas e entidades persistidas, além de simplificar a manutenção.

- **Cache com TTL Modular e Thread-Safe:** Implementei um mecanismo de cache baseado em `TTLCache`, encapsulado como um singleton thread-safe com uso de locks. Esse cache atua como uma camada intermediária antes do acesso ao banco, podendo ser aplicado de forma transparente via decorator. A lógica de controle (incluindo headers e TTL) foi centralizada em um helper (`get_or_compute`), mantendo o uso simples e padronizado.

- **Estratégia de Cache em Memória:** Considerando o contexto do projeto, optei por um cache em memória no próprio processo, evitando a complexidade operacional de soluções externas como Redis. A abordagem se mostrou eficiente, com bom desempenho e controle de concorrência já provido pela biblioteca utilizada.

- **Otimização com Índices Compostos:** Para consultas com agregações e filtros frequentes, foram definidos índices compostos diretamente no schema, especialmente em colunas como `categoria` e na combinação `(orgao, data_lancamento)`. Isso reduz significativamente o custo de leitura em cenários com maior volume de dados, mesmo utilizando SQLite.

- **Tratamento Explícito de Erros de Domínio:** Erros de negócio são tratados de forma explícita por meio de exceções customizadas, que são mapeadas para respostas HTTP apropriadas. Isso evita o vazamento de detalhes internos, como falhas de banco, e garante respostas mais previsíveis e seguras para a API.