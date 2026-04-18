import time
from threading import Lock
from typing import Callable, TypeVar, Tuple

from cachetools import TTLCache

T = TypeVar("T")

_cache: TTLCache = TTLCache(maxsize=256, ttl=60)
_lock = Lock()
_cache_timestamps: dict[str, float] = {}

def make_cache_key(filters: dict) -> str:
    clean_filters = {k: v for k, v in filters.items() if v is not None}
    
    sorted_items = sorted(clean_filters.items())
    
    return str(sorted_items)

def get_or_compute(
    key: str,
    compute_fn: Callable[[], T]
) -> Tuple[T, bool, int]:
    with _lock:
        if key in _cache:
            age = int(time.time() - _cache_timestamps[key])
            return _cache[key], True, age
        
        result = compute_fn()
        
        _cache[key] = result
        _cache_timestamps[key] = time.time()
        
        return result, False, 0

def clear_cache():
    with _lock:
        _cache.clear()
        _cache_timestamps.clear()

def get_cache_stats() -> dict:
    with _lock:
        return {
            "size": len(_cache),
            "maxsize": _cache.maxsize,
            "ttl": _cache.ttl,
            "entries": len(_cache_timestamps)
        }