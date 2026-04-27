from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from src.domain.models import Veiculo
from src.infra.database import Base, get_db


@pytest.fixture(scope="session")
def engine():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    yield test_engine
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def db_session(engine) -> Generator[Session, None, None]:
    testing_session_local = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = testing_session_local()

    session.query(Veiculo).delete()
    session.add_all(
        [
            Veiculo(
                veiculo="VAN_DIESEL",
                combustivel="diesel",
                fator_base=0.268,
                capacidade_max_kg=1200,
            ),
            Veiculo(
                veiculo="MOTO_FLEX",
                combustivel="flex",
                fator_base=0.089,
                capacidade_max_kg=30,
            ),
            Veiculo(
                veiculo="CAMINHAO_LEVE",
                combustivel="diesel",
                fator_base=0.512,
                capacidade_max_kg=3500,
            ),
        ]
    )
    session.commit()

    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
