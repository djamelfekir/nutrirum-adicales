from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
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


class HeartbeatIn(BaseModel):
    seconds: int = Field(60, ge=1, le=300)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=400, detail="Un compte existe déjà avec cet email")

    now = datetime.now(timezone.utc)
    tenant = Tenant(
        name=payload.company_name,
        currency="DZD",
        locale="fr-DZ",
        plan="free",
        plan_started_at=now,
    )
    db.add(tenant)
    db.flush()

    user = User(
        tenant_id=tenant.id,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role="admin",
        last_login_at=now,
    )
    db.add(user)
    db.flush()
    db.add(UserLoginEvent(tenant_id=tenant.id, user_id=user.id, logged_in_at=now))
    db.commit()

    token = create_access_token(str(user.id), str(tenant.id), user.role)
    return TokenOut(
        access_token=token,
        tenant_name=tenant.name,
        currency=tenant.currency,
        user_name=user.full_name,
        role=user.role,
    )


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Identifiants invalides")

    now = datetime.now(timezone.utc)
    user.last_login_at = now
    db.add(UserLoginEvent(tenant_id=user.tenant_id, user_id=user.id, logged_in_at=now))
    db.commit()

    tenant = db.get(Tenant, user.tenant_id)
    token = create_access_token(str(user.id), str(user.tenant_id), user.role)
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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Incrémente le temps actif sur l'application (plafonné à 300 s par ping)."""
    current_user.total_active_seconds = int(current_user.total_active_seconds or 0) + payload.seconds
    db.commit()
    return {"total_active_seconds": current_user.total_active_seconds}


@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retourne le profil authentifié, les dates d'abonnement et le temps passé."""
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
        "total_active_seconds": int(current_user.total_active_seconds or 0),
    }
