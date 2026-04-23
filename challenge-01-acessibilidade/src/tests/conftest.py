from collections.abc import Generator
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from main import app
from src.domain.models import Gasto, Orgao
from src.infra.cache import cache_clear
from src.infra.database import get_session


@pytest.fixture(name="engine")
def engine_fixture():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    yield engine
    SQLModel.metadata.drop_all(engine)


@pytest.fixture(name="session")
def session_fixture(engine) -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session


@pytest.fixture(name="client")
def client_fixture(session: Session) -> Generator[TestClient, None, None]:
    cache_clear()

    def override_get_session():
        yield session

    app.dependency_overrides[get_session] = override_get_session
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
    cache_clear()


@pytest.fixture(name="orgao")
def orgao_fixture(session: Session) -> Orgao:
    org = Orgao(nome="Ministério da Saúde", sigla="MS")
    session.add(org)
    session.commit()
    session.refresh(org)
    return org


@pytest.fixture(name="orgao_secundario")
def orgao_secundario_fixture(session: Session) -> Orgao:
    org = Orgao(nome="Ministério da Educação", sigla="MEC")
    session.add(org)
    session.commit()
    session.refresh(org)
    return org


def make_gasto(
    session: Session,
    orgao: Orgao,
    *,
    categoria: str = "Pessoal e Encargos Sociais",
    valor: Decimal = Decimal("100000.00"),
    ano: int = 2024,
    mes: int = 3,
    descricao: str = "Pagamento de servidores",
    favorecido: str = "Folha Consolidada",
) -> Gasto:
    from datetime import date

    gasto = Gasto(
        orgao_id=orgao.id,
        categoria=categoria,
        descricao=descricao,
        valor=valor,
        data_lancamento=date(ano, mes, 15),
        ano=ano,
        mes=mes,
        favorecido=favorecido,
    )
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto
