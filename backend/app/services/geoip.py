"""
Détection fiable du pays par adresse IP (multi-couches, sans dépendance obligatoire).

Ordre de priorité :
  1. En-têtes CDN / reverse-proxy (Cloudflare `CF-IPCountry`, etc.)
  2. Base locale MaxMind `GeoLite2-Country.mmdb` (si `GEOIP_DB_PATH` est défini et `geoip2` installé)
  3. Lookup HTTPS `ipwho.is` (avec cache mémoire TTL 24h et timeout 2.5s, désactivable via `GEOIP_HTTP_FALLBACK=false`)
  4. Fallback (`None`) : le endpoint décide alors selon la langue demandée.
"""
from __future__ import annotations

import ipaddress
import logging
import os
import time
from typing import Optional

import httpx
from fastapi import Request

from app.core.config import settings

logger = logging.getLogger(__name__)

_CACHE: dict[str, tuple[Optional[str], float]] = {}
_CACHE_TTL_OK = 60 * 60 * 24       # 24 h
_CACHE_TTL_MISS = 60 * 60          # 1 h
_CACHE_MAX_SIZE = 2000

_PROXY_COUNTRY_HEADERS = (
    "cf-ipcountry",
    "x-vercel-ip-country",
    "x-country-code",
    "geoip-country-code",
)


def _normalize_country(value: str | None) -> Optional[str]:
    if not value:
        return None
    code = value.strip().upper()
    if len(code) != 2 or not code.isalpha() or code in ("XX", "T1", "ZZ"):
        return None
    return code


def extract_client_ip(request: Request) -> Optional[str]:
    cf_ip = request.headers.get("cf-connecting-ip")
    if cf_ip:
        return cf_ip.strip()[:64]
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return None


def _is_public_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
        return not (ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_multicast or ip.is_link_local)
    except ValueError:
        return False


def _cache_get(ip: str) -> tuple[bool, Optional[str]]:
    entry = _CACHE.get(ip)
    if not entry:
        return False, None
    code, expires_at = entry
    if time.monotonic() > expires_at:
        _CACHE.pop(ip, None)
        return False, None
    return True, code


def _cache_set(ip: str, code: Optional[str]) -> None:
    if len(_CACHE) >= _CACHE_MAX_SIZE:
        # Nettoyage simple des plus anciennes entrées
        for old_key in list(_CACHE.keys())[:250]:
            _CACHE.pop(old_key, None)
    ttl = _CACHE_TTL_OK if code else _CACHE_TTL_MISS
    _CACHE[ip] = (code, time.monotonic() + ttl)


def _lookup_maxmind(ip: str) -> Optional[str]:
    db_path = settings.GEOIP_DB_PATH.strip()
    if not db_path or not os.path.isfile(db_path):
        return None
    try:
        import geoip2.database  # type: ignore[import-not-found]

        with geoip2.database.Reader(db_path) as reader:
            resp = reader.country(ip)
            return _normalize_country(resp.country.iso_code)
    except ImportError:
        logger.debug("Module geoip2 non installé — fallback sur lookup HTTPS.")
        return None
    except Exception as exc:
        logger.debug("Erreur lecture GeoLite2 pour %s : %s", ip, exc)
        return None


async def _lookup_http_api(ip: str) -> Optional[str]:
    """Interroge jusqu'à 3 services GeoIP gratuits sans clé (timeout court)."""
    providers = (
        (f"https://ipwho.is/{ip}?fields=success,country_code", "country_code", True),
        (f"https://api.country.is/{ip}", "country", False),
        (f"https://get.geojs.io/v1/ip/country/{ip}.json", "country", False),
    )
    async with httpx.AsyncClient(timeout=2.5) as client:
        for url, key, check_success in providers:
            try:
                res = await client.get(url)
                if res.status_code != 200:
                    continue
                data = res.json()
                if check_success and data.get("success") is False:
                    continue
                code = _normalize_country(data.get(key))
                if code:
                    return code
            except Exception as exc:
                logger.debug("Lookup IP %s indisponible pour %s : %s", url, ip, exc)
    return None


async def detect_country(request: Request) -> tuple[Optional[str], str, Optional[str]]:
    """
    Retourne `(country_code, source, client_ip)`.
    `source` ∈ {"cloudflare", "proxy_header", "maxmind", "ip_api", "fallback"}.
    """
    client_ip = extract_client_ip(request)

    # 1. En-têtes proxy / CDN (Cloudflare CF-IPCountry en priorité)
    for header in _PROXY_COUNTRY_HEADERS:
        code = _normalize_country(request.headers.get(header))
        if code:
            source = "cloudflare" if header == "cf-ipcountry" else "proxy_header"
            return code, source, client_ip

    # Si IP locale / privée / absente, ne pas interroger d'API externe
    if not client_ip or not _is_public_ip(client_ip):
        return None, "fallback", client_ip

    # Cache mémoire
    hit, cached_code = _cache_get(client_ip)
    if hit:
        return cached_code, "cache", client_ip

    # 2. MaxMind GeoLite2 local
    mm_code = _lookup_maxmind(client_ip)
    if mm_code:
        _cache_set(client_ip, mm_code)
        return mm_code, "maxmind", client_ip

    # 3. Fallback HTTPS ipwho.is (fiable, sans clé API, mis en cache 24h)
    if settings.GEOIP_HTTP_FALLBACK:
        api_code = await _lookup_http_api(client_ip)
        _cache_set(client_ip, api_code)
        if api_code:
            return api_code, "ip_api", client_ip

    return None, "fallback", client_ip
