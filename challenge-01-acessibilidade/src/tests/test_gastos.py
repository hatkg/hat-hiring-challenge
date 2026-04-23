from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from src.domain.models import Orgao
from src.tests.conftest import make_gasto


def test_should_return_empty_list_when_no_gastos_exist(client: TestClient):
    response = client.get("/gastos")
    assert response.status_code == 200
    data = response.json()
    assert data["items"] == []
    assert data["total"] == 0


def test_should_return_paginated_results_when_gastos_exist(
    client: TestClient, session: Session, orgao: Orgao
):
    for i in range(5):
        make_gasto(session, orgao, descricao=f"Gasto {i}")

    response = client.get("/gastos?page=1&page_size=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 3
    assert data["total"] == 5
    assert data["pages"] == 2


def test_should_return_second_page_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    for i in range(5):
        make_gasto(session, orgao, descricao=f"Gasto {i}")

    response = client.get("/gastos?page=2&page_size=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 2


def test_should_return_404_when_page_exceeds_total_pages(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao)

    response = client.get("/gastos?page=999&page_size=10")
    assert response.status_code == 404


def test_should_filter_by_orgao_correctly(
    client: TestClient, session: Session, orgao: Orgao, orgao_secundario: Orgao
):
    make_gasto(session, orgao)
    make_gasto(session, orgao_secundario)

    response = client.get("/gastos?orgao=Saúde")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["orgao_nome"] == "Ministério da Saúde"


def test_should_filter_by_ano_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, ano=2023)
    make_gasto(session, orgao, ano=2024)

    response = client.get("/gastos?ano=2023")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["ano"] == 2023


def test_should_filter_by_mes_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, mes=1)
    make_gasto(session, orgao, mes=6)

    response = client.get("/gastos?mes=6")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["mes"] == 6


def test_should_filter_by_categoria_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, categoria="Investimentos")
    make_gasto(session, orgao, categoria="Pessoal e Encargos Sociais")

    response = client.get("/gastos?categoria=Investimentos")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["categoria"] == "Investimentos"


def test_should_filter_by_valor_min_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, valor=Decimal("500.00"))
    make_gasto(session, orgao, valor=Decimal("50000.00"))

    response = client.get("/gastos?valor_min=1000")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert Decimal(data["items"][0]["valor"]) >= Decimal("1000")


def test_should_filter_by_valor_max_correctly(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, valor=Decimal("500.00"))
    make_gasto(session, orgao, valor=Decimal("50000.00"))

    response = client.get("/gastos?valor_max=1000")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert Decimal(data["items"][0]["valor"]) <= Decimal("1000")


def test_should_return_422_when_valor_min_greater_than_valor_max(client: TestClient):
    response = client.get("/gastos?valor_min=9999&valor_max=1")
    assert response.status_code == 422


def test_should_cap_page_size_at_100(
    client: TestClient, session: Session, orgao: Orgao
):
    response = client.get("/gastos?page_size=200")
    assert response.status_code == 422


def test_should_return_gasto_detail_when_id_exists(
    client: TestClient, session: Session, orgao: Orgao
):
    gasto = make_gasto(session, orgao)

    response = client.get(f"/gastos/{gasto.id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == gasto.id
    assert data["orgao_nome"] == orgao.nome


def test_should_return_404_when_gasto_id_does_not_exist(client: TestClient):
    response = client.get("/gastos/nonexistent-id")
    assert response.status_code == 404


def test_should_return_422_when_mes_is_invalid(client: TestClient):
    response = client.get("/gastos?mes=13")
    assert response.status_code == 422


def test_should_return_422_when_ano_is_out_of_range(client: TestClient):
    response = client.get("/gastos?ano=9999")
    assert response.status_code == 422


def test_should_return_orgao_info_in_gasto_response(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao)

    response = client.get("/gastos")
    assert response.status_code == 200
    item = response.json()["items"][0]
    assert item["orgao_nome"] == "Ministério da Saúde"
    assert item["orgao_sigla"] == "MS"
