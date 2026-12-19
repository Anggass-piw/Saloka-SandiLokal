"""Simple thread-safe sliding-window in-memory rate limiter per client IP."""

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import HTTPException, Request

from . import config


class RateLimiter:
    def __init__(self, max_requests: int = 60, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            self._sweep(cutoff)
            if len(bucket) >= self.max_requests:
                raise HTTPException(
                    status_code=429,
                    detail="Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu beberapa detik.",
                )
            bucket.append(now)

    def _sweep(self, cutoff: float) -> None:
        """Drop idle clients so the dictionary does not grow forever (called under lock)."""
        if len(self._hits) < 1024:
            return
        for stale in [k for k, b in self._hits.items() if not b or b[-1] <= cutoff]:
            del self._hits[stale]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


def client_key_from_request(request: Request) -> str:
    if config.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"
