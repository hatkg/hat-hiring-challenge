import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DEFAULT_SQLITE_URL = "sqlite:///./challenge.db"

def get_database_url() -> str:
    app_env = os.getenv("APP_ENV", "development").lower()

    if app_env == "production":
        database_url = os.getenv("DATABASE_URL")
        if not database_url:
            raise RuntimeError(
                "Em produção, defina DATABASE_URL com a conexão PostgreSQL."
            )

        if not database_url.startswith("postgres"):
            raise RuntimeError(
                "Em produção, DATABASE_URL deve apontar para PostgreSQL."
            )

        return database_url

    database_url = os.getenv("DATABASE_URL", DEFAULT_SQLITE_URL)
    if not database_url.startswith("sqlite"):
        raise RuntimeError(
            "Em desenvolvimento, DATABASE_URL deve apontar para SQLite."
        )

    return database_url

URL = get_database_url()
connect_args = {"check_same_thread": False} if URL.startswith("sqlite") else {}
engine = create_engine(URL, connect_args=connect_args, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()