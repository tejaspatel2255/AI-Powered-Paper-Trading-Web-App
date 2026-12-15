from __future__ import annotations

from abc import ABC, abstractmethod
import logging
import os
import threading
import time
from typing import Optional

from fastapi import HTTPException, Request, status

logger = logging.getLogger("uvicorn.info")


def get_client_ip(request: Optional[Request]) -> str:
    """
    Resolve client IP safely.
    Only trusts X-Forwarded-For when TRUST_PROXY_HEADERS=true (matching uvicorn --proxy-headers).
    """
    if request is None:
        return "127.0.0.1"
    trust_proxy = os.getenv("TRUST_PROXY_HEADERS", "false").strip().lower() == "true"
    if trust_proxy:
        xff = request.headers.get("x-forwarded-for", "")
        if xff:
            first_hop = xff.split(",")[0].strip()
            if first_hop:
                return first_hop
    return getattr(getattr(request, "client", None), "host", "127.0.0.1") or "127.0.0.1"


def get_rate_limit_key(request: Optional[Request], user_id: Optional[str] = None) -> str:
    """Key rate limits by authenticated user_id when present, otherwise client IP."""
    if user_id and isinstance(user_id, str):
        return f"user:{user_id}"
    return f"ip:{get_client_ip(request)}"


class RateLimitBackend(ABC):
    """Pluggable storage backend for rate limiting."""

    @abstractmethod
    def check_limit(self, key: str, endpoint: str, limit: int, window: int = 60) -> None:
        """Raise HTTP 429 if limit is exceeded within window."""

    @abstractmethod
    def record_hit(self, key: str, endpoint: str, window: int = 86400) -> None:
        """Record a request hit for key + endpoint."""

    @abstractmethod
    def clear(self) -> None:
        """Clear all recorded rate-limit state."""


class InMemoryRateLimitBackend(RateLimitBackend):
    """Thread-safe in-memory sliding-window rate limiter backend."""

    def __init__(self):
        self.requests: dict[str, dict[str, list[float]]] = {}
        self._lock = threading.Lock()

    def check_limit(self, key: str, endpoint: str, limit: int, window: int = 60) -> None:
        now = time.time()
        with self._lock:
            user_buckets = self.requests.get(key)
            if not user_buckets:
                return
            timestamps = user_buckets.get(endpoint)
            if not timestamps:
                return

            pruned = [t for t in timestamps if now - t < window]
            if not pruned:
                del user_buckets[endpoint]
                if not user_buckets:
                    del self.requests[key]
                return

            user_buckets[endpoint] = pruned
            if len(pruned) >= limit:
                oldest = pruned[0]
                retry_after = max(1, int(window - (now - oldest)))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded. Please try again after {retry_after} seconds.",
                    headers={
                        "Retry-After": str(retry_after),
                        "X-Debug-Rejected-By": "rate_limiter",
                    },
                )

    def record_hit(self, key: str, endpoint: str, window: int = 86400) -> None:
        now = time.time()
        with self._lock:
            user_buckets = self.requests.setdefault(key, {})
            timestamps = user_buckets.setdefault(endpoint, [])
            timestamps.append(now)
            # Bound memory per key/endpoint to max 24h retention
            if len(timestamps) > 500:
                user_buckets[endpoint] = [t for t in timestamps if now - t < window]

    def clear(self) -> None:
        with self._lock:
            self.requests.clear()


class RedisRateLimitBackend(RateLimitBackend):
    """Redis sliding-window rate limiter backend (used when REDIS_URL is configured)."""

    def __init__(self, redis_url: str):
        import redis  # type: ignore

        self._client = redis.Redis.from_url(redis_url, decode_responses=True)

    def _redis_key(self, key: str, endpoint: str, window: int) -> str:
        return f"rl:{window}:{key}:{endpoint}"

    def check_limit(self, key: str, endpoint: str, limit: int, window: int = 60) -> None:
        now = time.time()
        rkey = self._redis_key(key, endpoint, window)
        cutoff = now - window
        pipe = self._client.pipeline()
        pipe.zremrangebyscore(rkey, 0, cutoff)
        pipe.zcard(rkey)
        _, count = pipe.execute()
        if int(count) >= limit:
            oldest = self._client.zrange(rkey, 0, 0, withscores=True)
            retry_after = max(1, int(window - (now - oldest[0][1]))) if oldest else window
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Please try again after {retry_after} seconds.",
                headers={
                    "Retry-After": str(retry_after),
                    "X-Debug-Rejected-By": "rate_limiter",
                },
            )

    def record_hit(self, key: str, endpoint: str, window: int = 86400) -> None:
        now = time.time()
        member = f"{now}:{threading.get_ident()}"
        for w in (60, 86400):
            rkey = self._redis_key(key, endpoint, w)
            pipe = self._client.pipeline()
            pipe.zadd(rkey, {member: now})
            pipe.expire(rkey, w)
            pipe.execute()

    def clear(self) -> None:
        for rkey in self._client.scan_iter("rl:*"):
            self._client.delete(rkey)


class RateLimiter:
    """Rate limiter delegating to a pluggable backend (InMemory default, Redis if REDIS_URL set)."""

    def __init__(self, backend: Optional[RateLimitBackend] = None):
        if backend is not None:
            self.backend = backend
        else:
            redis_url = os.getenv("REDIS_URL", "").strip()
            if redis_url:
                try:
                    self.backend = RedisRateLimitBackend(redis_url)
                    logger.info("RateLimiter initialized with Redis backend.")
                except Exception as exc:
                    logger.warning(f"Failed to initialize Redis rate limiter, falling back to in-memory: {exc}")
                    self.backend = InMemoryRateLimitBackend()
            else:
                self.backend = InMemoryRateLimitBackend()

    @property
    def requests(self) -> dict:
        if isinstance(self.backend, InMemoryRateLimitBackend):
            return self.backend.requests
        return {}

    def check_limit(self, key: str, endpoint: str, limit: int, window: int = 60) -> None:
        self.backend.check_limit(key, endpoint, limit, window=window)

    def record_hit(self, key: str, endpoint: str, window: int = 86400) -> None:
        self.backend.record_hit(key, endpoint, window=window)

    def check_and_record(
        self,
        key: str,
        endpoint: str,
        per_minute: Optional[int] = None,
        per_day: Optional[int] = None,
    ) -> None:
        """Check both per-minute and per-day limits before recording a hit."""
        if per_minute is not None:
            self.check_limit(key, f"{endpoint}:min", limit=per_minute, window=60)
        if per_day is not None:
            self.check_limit(key, f"{endpoint}:day", limit=per_day, window=86400)
        if per_minute is not None:
            self.record_hit(key, f"{endpoint}:min", window=60)
        if per_day is not None:
            self.record_hit(key, f"{endpoint}:day", window=86400)

    def clear(self) -> None:
        self.backend.clear()
