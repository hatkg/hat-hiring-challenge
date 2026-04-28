# Desafio de Roteamento - Sustentabilidade

## Tópicos

- [Como rodar o projeto](#como-rodar-o-projeto)
- [Explicação dos algoritmos](#explicacao-dos-algoritmos)
- [Formulação de ideias e decisões de projeto](#formulacao-de-ideias-e-decisoes-de-projeto)

## Como rodar o projeto

1. Clone o repositório: `git clone <URL_DO_REPOSITORIO>`
2. Entre no diretório do projeto: `cd challenge-02-sustentabilidade`
3. Crie e ative um ambiente virtual:
   - Linux / macOS: `python3 -m venv venv && source venv/bin/activate`
   - Windows: `python -m venv venv && venv\Scripts\activate`

4. Instale as dependências: `pip install -r requirements.txt`
5. Configure variáveis de ambiente se necessário (ex.: `DATABASE_URL`).
6. Popule o banco de dados de desenvolvimento: `python seed.py`
7. Inicie o servidor de desenvolvimento (exemplo com Uvicorn): `uvicorn main:app --reload`

## Medição de Latência

Requisito alvo: **latência <= 500ms para listas com até 10 paradas.**

Para medir localmente:

1. Inicie o servidor de desenvolvimento:

```bash
uvicorn main:app --reload
```

2. Crie um arquivo `payload.json` com um exemplo de request (ex.: 5-10 paradas).

3. Meça o tempo de resposta usando `curl` (Linux/macOS) ou `curl` no Windows (PowerShell):

```bash
curl -s -o /dev/null -w "%{time_total}\n" -X POST http://127.0.0.1:8000/rotas/calcular \
	-H "Content-Type: application/json" -d @payload.json
```

Repita várias vezes e calcule a média. Para testes de carga mais robustos, use `hey`, `ab` (ApacheBench) ou `wrk`:

```bash
# exemplo com hey (100 requisições, 10 concorrentes)
hey -n 100 -c 10 -m POST -H "Content-Type: application/json" -d @payload.json http://127.0.0.1:8000/rotas/calcular
```

## Explicação dos algoritmos

### Força Bruta

O algoritmo de força bruta (TSP por permutações) gera todas as rotas possíveis entre as paradas e calcula a distância total de cada uma, selecionando a menor. Garante solução ótima, porém escala factorialmente e torna-se impraticável para mais de ~9 paradas.

### Branch and Bound

Branch and Bound divide o espaço de busca em subproblemas e poda ramos cuja estimativa de custo excede a melhor solução conhecida. É muito mais eficiente que força bruta para conjuntos maiores quando combinado com um bom limite inicial.

### Guloso (Greedy)

Um algoritmo guloso constrói rapidamente uma rota candidata (por exemplo, sempre escolhendo a próxima parada mais próxima). Não garante ótimos globais, mas é útil como heurística inicial ou quando o número de paradas é grande.

## Formulacao de ideias

1. Dado as paradas

```json
[
	{ "id": "deposito", "lat": -23.5505, "lng": -46.6333, "label": "Depósito Central SP" },
	{ "id": "p1", "lat": -23.5615, "lng": -46.656, "label": "Cliente A" },
	{ "id": "p2", "lat": -23.5489, "lng": -46.6388, "label": "Cliente B" },
	{ "id": "p3", "lat": -23.5701, "lng": -46.6218, "label": "Cliente C" }
]
```

farei que requests com ate **8** paradas use o algoritmo **Branch and Bound** por ser exato, ao inves de usar _Força Bruta_. Precisando apenas escolher uma forma de calcular um limite inicial.

2. Posso usar um algoritmo **"Guloso" (ou Greedy)** para calcular para paradas acima de **8** e aproveitar para calcular o limite inicial do **Branch and Bound**.

3. Preciso adicionar a verificacao do parametro `retornar_origem` para o algoritmo de Branch and Bound, para garantir que a rota otimizada retorne ao depósito caso seja solicitado. Isso envolve ajustar a função `calcular_branch_and_bound` para que ela considere a distância de retorno ao depósito ao calcular a distância total da rota otimizada, e garantir que a rota final inclua o depósito como destino final se `retornar_origem` for `True`.
