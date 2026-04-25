## Formulacao de ideias

Dado as paradas

```json
[
	{ "id": "deposito", "lat": -23.5505, "lng": -46.6333, "label": "Depósito Central SP" },
	{ "id": "p1", "lat": -23.5615, "lng": -46.656, "label": "Cliente A" },
	{ "id": "p2", "lat": -23.5489, "lng": -46.6388, "label": "Cliente B" },
	{ "id": "p3", "lat": -23.5701, "lng": -46.6218, "label": "Cliente C" }
]
```

farei que requests com ate **8** paradas use o algoritmo **Branch and Bound** por ser exato, ao inves de usar _Força Bruta_. Precisando apenas escolher uma forma de calcular um limite inicial.

Posso usar um algoritmo **"Guloso" (ou Greedy)** para calcular para paradas acima de **8** e aproveitar para calcular o limite inicial do **Branch and Bound**.
