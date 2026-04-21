from datetime import date

from sqlmodel import Session

from src.domain.models import Gasto
from src.tests.conftest import engine

def popular_gastos():
    with Session(engine) as session:
        session.add_all(
            [
                Gasto(
                    orgao="Ministério da Saúde",
                    categoria="Medicamentos",
                    descricao="Compra de vacinas",
                    valor=15000.0,
                    data_lancamento=date(2024, 1, 10),
                    favorecido="Fornecedor A",
                ),
                Gasto(
                    orgao="Ministério da Educação",
                    categoria="Infraestrutura",
                    descricao="Reforma de escola",
                    valor=30000.0,
                    data_lancamento=date(204, 2, 5),
                    favorecido="Construtora B",
                ),
                Gasto(
                    orgao="Ministério da Saúde",
                    categoria="Equipamentos",
                    descricao="Compra de Respiradores",
                    valor=20000.0,
                    data_lancamento=date(2024, 1, 15),
                    favorecido="Empresa C"
                ),
            ]
        )
        session.commit()

def test_listar_gastos_vazio(client):
    response = client.get("/gastos")

    assert response.status_code == 200
    data = response.json()

    assert data["items"] == []
    assert data["total"] == 0

def test_listar_gastos_com_filtro_combinado(client):
    popular_gastos()

    response = client.get(
        "/gastos",
        params={
            "orgao": "Ministério da Saúde",
            "ano": 2024,
            "mes": 1,
        },
    )

    assert response.status_code == 200
    data = response.json()

    assert data["total"] == 2
    assert len(data["items"]) == 2
    assert all(item["orgao"] == "Ministério da Saúde" for item in data["items"])

def test_listar_gastos_pagina_inexistente(client):
    popular_gastos()

    response = client.get("/gastos", params={"page": 10, "page_size": 10})

    assert response.status_code == 200
    data = response.json()

    assert data["items"] == []
    assert data["total"] == 3

def test_detalhar_gasto_por_id(client):
    popular_gastos()

    lista = client.get("/gastos").json()
    gasto_id = lista["items"][0]["id"]

    response = client.get(f"/gastos/{gasto_id}")

    assert response.status_code == 200
    data = response.json()

    assert data["id"] == gasto_id
    assert "orgao" in data
    assert "categoria" in data

    