import time
from typing import Any


class TTLCache:
    def __init__(self):
        self._store: dict[str, tuple[float, Any]] = {}

    def get(self, key: str):
        item = self._store.get(key)

        if item is None:
            return None

        expires_at, value = item

        if time.time() > expires_at:
            del self._store[key]
            return None

        return value

    def set(self, key: str, value: Any, ttl_seconds: int):
        expires_at = time.time() + ttl_seconds
        self._store[key] = (expires_at, value)