from __future__ import annotations

import secrets
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.db.models import Tenant, User, UserLoginEvent
from app.schemas.api import LoginIn, RegisterIn, TokenOut

router = APIRouter(prefix="/auth", tags=["Auth"])


def _effective_plan(tenant: Tenant | None) -> str:
    if not tenant:
        return "free"
    if tenant.plan in ("pro", "enterprise") and tenant.plan_expires_at:
        if tenant.plan_expires_at > datetime.now(timezone.utc):
            return tenant.plan
        return "free"
    return tenant.plan


def _extract_client_ip(request: Request) -> str | None:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()[:64]
    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return None


class HeartbeatIn(BaseModel):
    seconds: int = Field(60, ge=1, le=300)


class LocationIn(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)


def _is_mobile_ua(request: Request) -> bool:
    ua = (request.headers.get("user-agent") or "").lower()
    return any(tok in ua for tok in ("mobile", "android", "iphone", "ipad", "ipod", "blackberry", "iemobile", "opera mini"))


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, request: Request, db: Session = Depends(get_db)):
    if not payload.accepted_terms:
        raise HTTPException(
            status_code=400,
            detail="Vous devez accepter les conditions d'utilisation pour créer un compte.",
        )
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=400, detail="Un compte existe déjà avec cet email")

    now = datetime.now(timezone.utc)
    ip = _extract_client_ip(request)
    tenant = Tenant(
        name=payload.company_name,
        currency="DZD",
        locale="fr-DZ",
        plan="free",
        plan_started_at=now,
    )
    db.add(tenant)
    db.flush()

    is_mobile = _is_mobile_ua(request)
    session_id = ("m:" if is_mobile else "d:") + secrets.token_hex(16)
    user = User(
        tenant_id=tenant.id,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role="admin",
        last_login_at=now,
        last_login_ip=ip,
        active_session_id=None if is_mobile else session_id,
        active_mobile_session_id=session_id if is_mobile else None,
    )
    db.add(user)
    db.flush()
    db.add(UserLoginEvent(tenant_id=tenant.id, user_id=user.id, ip_address=ip, logged_in_at=now))
    db.commit()

    token = create_access_token(str(user.id), str(tenant.id), user.role, session_id=session_id)
    return TokenOut(
        access_token=token,
        tenant_name=tenant.name,
        currency=tenant.currency,
        user_name=user.full_name,
        role=user.role,
    )


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, request: Request, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Identifiants invalides")

    now = datetime.now(timezone.utc)
    ip = _extract_client_ip(request)
    user.last_login_at = now
    user.last_login_ip = ip
    is_mobile = _is_mobile_ua(request)
    session_id = (("m:" if is_mobile else "d:") + secrets.token_hex(16)) if user.role != "super_admin" else None
    if session_id:
        if is_mobile:
            user.active_mobile_session_id = session_id
        else:
            user.active_session_id = session_id
    db.add(UserLoginEvent(tenant_id=user.tenant_id, user_id=user.id, ip_address=ip, logged_in_at=now))
    db.commit()

    tenant = db.get(Tenant, user.tenant_id)
    token = create_access_token(str(user.id), str(user.tenant_id), user.role, session_id=session_id)
    return TokenOut(
        access_token=token,
        tenant_name=tenant.name if tenant else "",
        currency=tenant.currency if tenant else "DZD",
        user_name=user.full_name,
        role=user.role,
    )


@router.post("/heartbeat")
def heartbeat(
    payload: HeartbeatIn,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Incrémente le temps actif sur l'application et rafraîchit la dernière IP."""
    current_user.total_active_seconds = int(current_user.total_active_seconds or 0) + payload.seconds
    ip = _extract_client_ip(request)
    if ip:
        current_user.last_login_ip = ip
    db.commit()
    return {"total_active_seconds": current_user.total_active_seconds}


@router.post("/location")
def update_location(
    payload: LocationIn,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Enregistre la dernière position GPS (si autorisée par l'utilisateur sur son téléphone)."""
    now = datetime.now(timezone.utc)
    ip = _extract_client_ip(request)
    current_user.last_latitude = Decimal(f"{payload.latitude:.6f}")
    current_user.last_longitude = Decimal(f"{payload.longitude:.6f}")
    current_user.last_location_at = now
    if ip:
        current_user.last_login_ip = ip
    db.commit()
    return {"saved": True, "latitude": payload.latitude, "longitude": payload.longitude}


@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tenant = db.get(Tenant, current_user.tenant_id)
    return {
        "user_id": str(current_user.id),
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "tenant_id": str(current_user.tenant_id),
        "tenant_name": tenant.name if tenant else "",
        "currency": tenant.currency if tenant else "DZD",
        "plan": tenant.plan if tenant else "free",
        "effective_plan": _effective_plan(tenant),
        "started_at": tenant.plan_started_at if tenant else None,
        "expires_at": tenant.plan_expires_at if tenant else None,
        "last_login_at": current_user.last_login_at,
        "last_login_ip": current_user.last_login_ip,
        "last_latitude": float(current_user.last_latitude) if current_user.last_latitude is not None else None,
        "last_longitude": float(current_user.last_longitude) if current_user.last_longitude is not None else None,
        "total_active_seconds": int(current_user.total_active_seconds or 0),
    }
