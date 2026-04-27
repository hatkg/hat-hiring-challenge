import pytest

from src.infra.database import DEFAULT_SQLITE_URL, get_database_url


def test_get_database_url_default_development(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)

    assert get_database_url() == DEFAULT_SQLITE_URL


def test_get_database_url_development_invalid_database(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("DATABASE_URL", "postgresql://localhost/db")

    with pytest.raises(RuntimeError):
        get_database_url()


def test_get_database_url_production_missing_database_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(RuntimeError):
        get_database_url()


def test_get_database_url_production_invalid_database(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "sqlite:///tmp.db")

    with pytest.raises(RuntimeError):
        get_database_url()


def test_get_database_url_production_postgres(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost/db")

    assert get_database_url() == "postgresql://user:pass@localhost/db"
