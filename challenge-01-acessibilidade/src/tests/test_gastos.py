from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_listar_gastos_sem_filtro():
    response = client.get("/gastos")
    assert response.status_code == 200

    data = response.json()
    assert "items" in data
    assert "total" in data


def test_listar_gastos_com_filtro():
    response = client.get("/gastos?orgao=Ministério da Saúde")
    assert response.status_code == 200


def test_valor_min_maior_que_max():
    response = client.get("/gastos?valor_min=1000&valor_max=10")
    assert response.status_code == 400


def test_pagina_invalida():
    response = client.get("/gastos?page=0")
    assert response.status_code == 400


def test_detalhar_gasto_inexistente():
    response = client.get("/gastos/nao-existe")
    assert response.status_code == 404