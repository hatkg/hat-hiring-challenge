import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, create_engine, Session
from sqlalchemy.pool import StaticPool

from main import app
from src.infra.database import get_session
from src.domain.models import Gasto

engine = create_engine(
    "sqlite://", 
    echo=False,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
    )

def get_test_session():
    with Session(engine) as session:
        yield session

app.dependency_overrides[get_session] = get_test_session

@pytest.fixture(name="client")
def client_fixture():
    SQLModel.metadata.create_all(engine)

    with TestClient(app) as client:
        yield client

    SQLModel.metadata.drop_all(engine)