from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_listar_orgaos():
    response = client.get("/orgaos")
    assert response.status_code == 200

    data = response.json()
    assert "items" in data
    assert "total" in data
    assert isinstance(data["items"], list)


def test_resumo_sem_filtro():
    response = client.get("/gastos/resumo")
    assert response.status_code == 200

    data = response.json()
    assert "totais_por_categoria" in data
    assert "top_5_despesas" in data
    assert isinstance(data["totais_por_categoria"], list)
    assert isinstance(data["top_5_despesas"], list)


def test_resumo_com_filtro():
    response = client.get("/gastos/resumo?ano=2024")
    assert response.status_code == 200

    data = response.json()
    assert "totais_por_categoria" in data
    assert "top_5_despesas" in data


def test_resumo_valor_min_maior_que_valor_max():
    response = client.get("/gastos/resumo?valor_min=1000&valor_max=10")
    assert response.status_code == 400


def test_resumo_cache_hit_miss():
    # usar uma combinação rara para evitar cache prévio
    url = "/gastos/resumo?ano=2023&mes=1&categoria=Diárias&valor_min=123&valor_max=999999"

    first = client.get(url)
    second = client.get(url)

    assert first.status_code == 200
    assert second.status_code == 200

    assert first.headers["x-cache"] == "MISS"
    assert second.headers["x-cache"] == "HIT"


def test_mes_invalido_em_gastos():
    response = client.get("/gastos?mes=13")
    assert response.status_code == 400


def test_mes_invalido_em_resumo():
    response = client.get("/gastos/resumo?mes=13")
    assert response.status_code == 400


def test_page_size_maior_que_100():
    response = client.get("/gastos?page_size=101")
    assert response.status_code == 400


def test_page_size_invalido():
    response = client.get("/gastos?page_size=0")
    assert response.status_code == 400


def test_pagina_inexistente_retorna_lista_vazia():
    response = client.get("/gastos?page=9999&page_size=10")
    assert response.status_code == 200

    data = response.json()
    assert data["items"] == []