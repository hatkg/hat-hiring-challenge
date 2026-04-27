from fastapi.testclient import TestClient


def build_paradas(total: int) -> list[dict]:
    base_lat = -23.5505
    base_lng = -46.6333
    paradas = [
        {
            "id": "deposito",
            "lat": base_lat,
            "lng": base_lng,
            "label": "Deposito",
        }
    ]

    for idx in range(1, total):
        paradas.append(
            {
                "id": f"p{idx}",
                "lat": base_lat + (0.001 * idx),
                "lng": base_lng - (0.001 * idx),
                "label": f"P{idx}",
            }
        )

    return paradas


def build_payload(total_paradas: int, retornar_origem: bool = False) -> dict:
    return {
        "veiculo": "VAN_DIESEL",
        "peso_carga_kg": 800,
        "retornar_origem": retornar_origem,
        "paradas": build_paradas(total_paradas),
    }


def test_health_check(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"


def test_listar_perfis(client: TestClient) -> None:
    response = client.get("/veiculos/perfis")

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 3
    assert {item["veiculo"] for item in body} == {
        "VAN_DIESEL",
        "MOTO_FLEX",
        "CAMINHAO_LEVE",
    }


def test_calcular_rota_rejeita_menos_de_duas_paradas(client: TestClient) -> None:
    response = client.post("/rotas/calcular", json=build_payload(1))

    assert response.status_code == 400


def test_calcular_rota_rejeita_mais_de_quinze_paradas(client: TestClient) -> None:
    response = client.post("/rotas/calcular", json=build_payload(16))

    assert response.status_code == 400


def test_calcular_rota_usa_algoritmo_exato_ate_oito(client: TestClient) -> None:
    response = client.post("/rotas/calcular", json=build_payload(5, retornar_origem=True))

    assert response.status_code == 200
    body = response.json()
    assert body["algoritmo_usado"] == "exato"
    assert "rota_otimizada" in body
    assert body["emissao_total_kg_co2"] >= 0


def test_calcular_rota_usa_algoritmo_heuristico_acima_de_oito(client: TestClient) -> None:
    response = client.post("/rotas/calcular", json=build_payload(9, retornar_origem=True))

    assert response.status_code == 200
    body = response.json()
    assert body["algoritmo_usado"] == "heuristico"
    assert len(body["rota_otimizada"]) >= 9


def test_comparar_rotas_retorna_estrutura_esperada(client: TestClient) -> None:
    response = client.post("/rotas/comparar", json=build_payload(5, retornar_origem=True))

    assert response.status_code == 200
    body = response.json()
    assert "menor_emissao" in body
    assert "menor_distancia" in body
    assert body["diferenca_percentual_co2"] == 0.0


def test_comparar_rotas_rejeita_menos_de_duas_paradas(client: TestClient) -> None:
    response = client.post("/rotas/comparar", json=build_payload(1))

    assert response.status_code == 400
    assert response.json()["detail"] == "Informe ao menos 2 paradas."


def test_comparar_rotas_com_nove_paradas_cai_no_fluxo_heuristico(client: TestClient) -> None:
    response = client.post("/rotas/comparar", json=build_payload(9))

    assert response.status_code == 200
    body = response.json()
    assert len(body["menor_distancia"]["rota"]) == 9
    assert body["diferenca_percentual_co2"] == 0.0


def test_comparar_rotas_rejeita_mais_de_quinze_paradas(client: TestClient) -> None:
    response = client.post("/rotas/comparar", json=build_payload(16))

    assert response.status_code == 400
