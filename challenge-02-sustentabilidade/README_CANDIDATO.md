# README — Candidato

## Como executar

```bash
# produção
docker compose up --build

# desenvolvimento (hot reload)
docker compose -f docker-compose.dev.yml up --build
```

API em `http://localhost:8001`.

---

## Exemplo rápido

```bash
curl -s -X POST http://localhost:8001/rotas/calcular \
  -H "Content-Type: application/json" \
  -d '{
    "veiculo": "VAN_DIESEL",
    "peso_carga_kg": 800,
    "retornar_origem": true,
    "paradas": [
      {"id": "deposito", "lat": -23.5505, "lng": -46.6333},
      {"id": "p1",       "lat": -23.5615, "lng": -46.6560},
      {"id": "p2",       "lat": -23.5489, "lng": -46.6388},
      {"id": "p3",       "lat": -23.5701, "lng": -46.6218}
    ]
  }'
```

---

## Arquitetura

```
cmd/api/          → entrypoint, http.Server com timeouts
internal/
  domain/         → structs de domínio sem dependências externas
  repository/     → interface VeiculoRepository + impl in-memory
  service/        → algoritmos, cálculo de emissão, orquestração
  httpapi/        → handlers, DTOs, mapper, validação
  util/           → math puro (haversine)
```

Fluxo: `handler → valida → busca veículo → service → mapper → resposta`

---

## Decisões não-óbvias

**`funcaoCusto` como parâmetro dos algoritmos**
`/calcular` e `/comparar` compartilham a mesma engine. O critério de otimização (emissão ou distância) é injetado como `func(emissao, distancia float64) float64`, eliminando duplicação sem abstrações extras.

**Sem framework HTTP**
Go 1.22+ suporta roteamento por método nativamente. Três endpoints não justificam dependência externa.

**Repository pattern nos veículos**
A interface `VeiculoRepository` permite trocar a implementação in-memory por banco ou arquivo de config sem tocar nos handlers.

---

## Performance

Benchmarks em AMD Ryzen 5 4500 (WSL2):

| Paradas | Algoritmo | Latência |
|---------|-----------|---------|
| 8 | Força bruta `O(n!)` | ~44ms |
| 10 | Nearest Neighbor `O(n²)` | < 1ms |
| 15 | Nearest Neighbor `O(n²)` | < 1ms |

Gargalo conhecido na força bruta: ~320k chamadas de haversine para 8 paradas. Uma matriz de distâncias pré-computada reduziria para 64 chamadas (~1ms), mas o requisito de 500ms já é atendido sem ela.

---

## Testes

```bash
go test ./...           # 26 testes, 78.9% cobertura
go test -bench=. ./internal/service/
```

Os 26 testes cobrem comportamentos reais: boundary conditions de validação, corretude do algoritmo de otimização (a rota retornada é provadamente ≤ à ordem original), edge cases como capacidade zero sem pânico, e haversine contra coordenadas reais com delta explícito. Nenhum teste foi escrito para inflar cobertura — o `httpapi` fica em 66% porque o middleware de log e o branch de erro de serialização não têm comportamento testável relevante.

---

## Limitações do modelo de emissão

A fórmula ignora velocidade média, tipo de via, perfil de aceleração, altitude e congestionamento. Para produção, esses fatores seriam parametrizados ou obtidos de APIs especializadas.
