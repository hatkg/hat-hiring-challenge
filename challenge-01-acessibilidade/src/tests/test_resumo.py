from datetime import date

from sqlmodel import Session

from src.domain.models import Gasto
from src.infra.cache import cache
from src.tests.conftest import engine

def popular_gastos_resumo():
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
                    data_lancamento=date(2024, 2, 5),
                    favorecido="Construtora B",
                ),
                Gasto(
                    orgao="Ministério da Saúde",
                    categoria="Medicamentos",
                    descricao="Compra de remédios",
                    valor=5000.0,
                    data_lancamento=date(2024, 1, 20),
                    favorecido="Fornecedor C",
                ),
            ]
        )
        session.commit()

def test_resumo_retorna_agregacoes(client):
    cache.clear()
    popular_gastos_resumo()

    response = client.get("/gastos/resumo")

    assert response.status_code == 200
    data = response.json()

    assert "total_por_categoria" in data
    assert "top_5_maiores_despesas" in data
    assert len(data["top_5_maiores_despesas"]) > 0

def test_resumo_cache_hit(client):
    cache.clear()
    popular_gastos_resumo()

    primeira = client.get("/gastos/resumo")
    segunda = client.get("/gastos/resumo")

    assert primeira.status_code == 200
    assert segunda.status_code == 200
    assert primeira.headers["X-Cache"] == "MISS"
    assert segunda.headers["X-Cache"] == "HIT"