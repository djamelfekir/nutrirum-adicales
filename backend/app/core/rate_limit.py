from __future__ import annotations

import threading
import time
from collections import deque
from typing import Deque, Dict, Tuple

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Limitation de débit glissante (thread-safe, sans dépendance Redis externe).
    Supporte Cloudflare (CF-Connecting-IP) et reverse-proxy Caddy (X-Forwarded-For).
    """

    def __init__(self, app):
        super().__init__(app)
        self._lock = threading.Lock()
        self._buckets: Dict[str, Deque[float]] = {}
        self._last_cleanup = time.monotonic()

    @staticmethod
    def _client_ip(request: Request) -> str:
        cf_ip = request.headers.get("cf-connecting-ip")
        if cf_ip:
            return cf_ip.strip()[:64]
        xff = request.headers.get("x-forwarded-for")
        if xff:
            return xff.split(",")[0].strip()[:64]
        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()[:64]
        if request.client and request.client.host:
            return str(request.client.host)[:64]
        return "unknown"

    @staticmethod
    def _limit_for(path: str) -> Tuple[str, int, int] | None:
        if path in ("/health", "/docs", "/openapi.json", "/redoc"):
            return None
        if path.startswith("/api/v1/auth/login") or path.startswith("/api/v1/auth/register"):
            return ("auth", 15, 60)
        if path.startswith("/api/v1/compute/"):
            return ("compute", 60, 60)
        if path.startswith("/api/v1/"):
            return ("api", 180, 60)
        return None

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":
            return await call_next(request)
        rule = self._limit_for(request.url.path)
        if rule is None:
            return await call_next(request)

        bucket_name, max_requests, window_seconds = rule
        ip = self._client_ip(request)
        key = f"{bucket_name}:{ip}"
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            # Nettoyage périodique des anciennes clés pour garder une mémoire bornée
            if now - self._last_cleanup > 300:
                stale_keys = [
                    k for k, dq in self._buckets.items() if not dq or dq[-1] < now - 120
                ]
                for k in stale_keys:
                    self._buckets.pop(k, None)
                self._last_cleanup = now

            dq = self._buckets.setdefault(key, deque())
            while dq and dq[0] < cutoff:
                dq.popleft()

            if len(dq) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - dq[0])))
                return JSONResponse(
                    status_code=429,
                    headers={"Retry-After": str(retry_after)},
                    content={
                        "detail": (
                            "Trop de requêtes détectées depuis votre adresse IP. "
                            f"Veuillez réessayer dans {retry_after} secondes."
                        )
                    },
                )
            dq.append(now)

        return await call_next(request)
