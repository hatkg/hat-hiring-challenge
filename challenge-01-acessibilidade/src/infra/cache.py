from cachetools import TTLCache

from src.domain.schemas import GastoFilter, ResumoResponse

_cache: TTLCache = TTLCache(maxsize=256, ttl=60)


def cache_get(filters: GastoFilter) -> ResumoResponse | None:
    return _cache.get(filters.cache_key())


def cache_set(filters: GastoFilter, value: ResumoResponse) -> None:
    _cache[filters.cache_key()] = value


def cache_clear() -> None:
    """Used in tests to reset state between runs."""
    _cache.clear()
