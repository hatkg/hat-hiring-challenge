from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from src.domain.models import Orgao
from src.tests.conftest import make_gasto


def test_should_return_x_cache_miss_on_first_call(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao)

    response = client.get("/gastos/resumo")
    assert response.status_code == 200
    assert response.headers["x-cache"] == "MISS"


def test_should_return_x_cache_hit_on_second_call_with_same_filters(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao)

    client.get("/gastos/resumo")
    response = client.get("/gastos/resumo")
    assert response.status_code == 200
    assert response.headers["x-cache"] == "HIT"


def test_should_return_x_cache_miss_when_filters_differ(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, ano=2024)

    client.get("/gastos/resumo?ano=2024")
    response = client.get("/gastos/resumo?ano=2023")
    assert response.status_code == 200
    assert response.headers["x-cache"] == "MISS"


def test_should_return_correct_total_por_categoria(
    client: TestClient, session: Session, orgao: Orgao
):
    make_gasto(session, orgao, categoria="Investimentos", valor=Decimal("1000.00"))
    make_gasto(session, orgao, categoria="Investimentos", valor=Decimal("2000.00"))
    make_gasto(
        session,
        orgao,
        categoria="Pessoal e Encargos Sociais",
        valor=Decimal("500.00"),
    )

    response = client.get("/gastos/resumo")
    assert response.status_code == 200
    data = response.json()

    totais = {item["categoria"]: Decimal(item["total"]) for item in data["total_por_categoria"]}
    assert totais["Investimentos"] == Decimal("3000.00")
    assert totais["Pessoal e Encargos Sociais"] == Decimal("500.00")


def test_should_return_top5_maiores_ordered_by_valor_desc(
    client: TestClient, session: Session, orgao: Orgao
):
    valores = [Decimal(str(v)) for v in [100, 500, 300, 700, 200, 900, 400]]
    for v in valores:
        make_gasto(session, orgao, valor=v)

    response = client.get("/gastos/resumo")
    assert response.status_code == 200
    top5 = response.json()["top5_maiores"]

    assert len(top5) == 5
    valores_top5 = [Decimal(item["valor"]) for item in top5]
    assert valores_top5 == sorted(valores_top5, reverse=True)
    assert valores_top5[0] == Decimal("900")


def test_should_apply_filters_to_resumo(
    client: TestClient, session: Session, orgao: Orgao, orgao_secundario: Orgao
):
    make_gasto(session, orgao, categoria="Investimentos", valor=Decimal("1000.00"))
    make_gasto(
        session, orgao_secundario, categoria="Investimentos", valor=Decimal("2000.00")
    )

    response = client.get("/gastos/resumo?orgao=Saúde")
    assert response.status_code == 200
    data = response.json()

    totais = {item["categoria"]: Decimal(item["total"]) for item in data["total_por_categoria"]}
    assert totais.get("Investimentos") == Decimal("1000.00")


def test_should_return_empty_resumo_when_no_gastos(client: TestClient):
    response = client.get("/gastos/resumo")
    assert response.status_code == 200
    data = response.json()
    assert data["total_por_categoria"] == []
    assert data["top5_maiores"] == []


def test_should_return_orgaos_list(client: TestClient, session: Session, orgao: Orgao):
    response = client.get("/orgaos")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["sigla"] == "MS"
