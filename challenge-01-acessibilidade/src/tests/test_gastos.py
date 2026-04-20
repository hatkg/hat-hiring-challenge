def test_listar_gastos_sem_filtro(client, seed):
    response = client.get("/gastos")

    assert response.status_code == 200
    data = response.json()

    assert data["total"] == 3
    assert len(data["items"]) == 3


def test_filtro_combinado(client, seed):
    response = client.get(
        "/gastos?orgao=Ministério da Saúde&categoria=Investimentos"
    )

    assert response.status_code == 200
    data = response.json()

    assert data["total"] == 2
    assert all(item["orgao"] == "Ministério da Saúde" for item in data["items"])


def test_pagina_inexistente(client, seed):
    response = client.get("/gastos?page=10&page_size=10")

    assert response.status_code == 404
    assert response.json()["detail"] == "Página não encontrada"


def test_valor_min_maior_que_valor_max(client):
    response = client.get("/gastos?valor_min=1000&valor_max=100")

    assert response.status_code == 400