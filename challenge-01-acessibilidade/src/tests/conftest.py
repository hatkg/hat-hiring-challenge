import pytest
from sqlmodel import SQLModel, Session, create_engine
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from main import create_app
from src.api.dependencies import get_session
from src.domain.models import Gasto

from datetime import date
from uuid import uuid4


@pytest.fixture(name="session")
def session_fixture():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    SQLModel.metadata.create_all(engine)

    with Session(engine) as session:
        yield session

@pytest.fixture(name="client")
def client_fixture(session: Session):
    app = create_app()

    def get_session_override():
        return session

    app.dependency_overrides[get_session] = get_session_override

    return TestClient(app)

@pytest.fixture(name="seed")
def seed_data_fixture(session: Session):
    gastos = [
        Gasto(
            id=uuid4(),
            orgao="Ministério da Saúde",
            categoria="Investimentos",
            descricao="Equipamentos hospitalares",
            valor=1000,
            data_lancamento=date(2024, 3, 10),
            favorecido="Empresa A",
        ),
        Gasto(
            id=uuid4(),
            orgao="Ministério da Educação",
            categoria="Custeio",
            descricao="Material escolar",
            valor=500,
            data_lancamento=date(2024, 3, 15),
            favorecido="Empresa B",
        ),
        Gasto(
            id=uuid4(),
            orgao="Ministério da Saúde",
            categoria="Investimentos",
            descricao="Reforma hospital",
            valor=2000,
            data_lancamento=date(2023, 5, 20),
            favorecido="Empresa C",
        ),
    ]

    for g in gastos:
        session.add(g)

    session.commit()

    return gastos