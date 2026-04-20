from typing import Generator

from cachetools import TTLCache
from sqlmodel import Session

from src.infra.cache import _cache
from src.infra.database import engine


def get_db() -> Generator[Session, None, None]:
    session = Session(engine)
    try:
        yield session
    finally:
        session.close()


def get_cache() -> TTLCache:
    return _cache
