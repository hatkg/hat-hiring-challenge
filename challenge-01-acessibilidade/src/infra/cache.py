from cachetools import TTLCache
from typing import Any, Tuple

# Cache global em memória
cache = TTLCache(maxsize=1000, ttl=60)

def make_cache_key(filters) -> Tuple:
   
    return (
        filters.orgao,
        filters.categoria,
        filters.ano,
        filters.mes,
        filters.valor_min,
        filters.valor_max,
    )

def get_from_cache(key):
    return cache.get(key)

def set_in_cache(key, value):
    cache[key] = value