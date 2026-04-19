import tempfile
import os

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, create_engine, SQLModel, delete, select

import src.infra.database as db_module

test_db_fd, test_db_path = tempfile.mkstemp(suffix=".db")
os.close(test_db_fd)

test_engine = create_engine(
    f"sqlite:///{test_db_path}",
    connect_args={"check_same_thread": False}
)

db_module.engine = test_engine

from main import app
from src.api.dependencies import get_db, get_cache
from src.domain.models import Gasto
from src.infra.cache import clear_cache, _cache, get_cache_stats
from src.infra.seed import seed_database

SQLModel.metadata.create_all(test_engine)

@pytest.fixture
def db_session():
    session = Session(test_engine)
    try:
        yield session
    finally:
        session.close()
        session = Session(test_engine)
        session.exec(delete(Gasto))
        session.commit()
        session.close()

@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session
    
    def override_get_cache():
        return _cache
    
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_cache] = override_get_cache
    
    clear_cache()
    
    test_client = TestClient(app)
    
    try:
        yield test_client
    finally:
        app.dependency_overrides.clear()
        get_cache_stats()
        clear_cache()

def pytest_sessionfinish(session, exitstatus):
    try:
        if os.path.exists(test_db_path):
            os.unlink(test_db_path)
    except Exception:
        pass

@pytest.fixture
def gastos_seed(db_session):
    seed_database(db_session, count=20)
    
    gastos = list(db_session.exec(select(Gasto)).all())
    
    return gastos