from __future__ import annotations

import secrets
import string
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.db.models import LicenseKey, SavedRationSnapshot, Tenant, User, UserLoginEvent
from app.services.email_service import send_activation_email, send_expiry_reminder_email

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

_ALPHABET = string.ascii_uppercase + string.digits


def _generate_code(prefix: str = "ADIC-PRO") -> str:
    part1 = "".join(secrets.choice(_ALPHABET) for _ in range(4))
    part2 = "".join(secrets.choice(_ALPHABET) for _ in range(4))
    return f"{prefix}-{part1}-{part2}"


def _effective_plan(tenant: Tenant) -> str:
    if tenant.plan in ("pro", "enterprise") and tenant.plan_expires_at:
        if tenant.plan_expires_at > datetime.now(timezone.utc):
            return tenant.plan
        return "free"
    return tenant.plan


def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé au développeur (super_admin).",
        )
    return current_user


class GenerateLicenseIn(BaseModel):
    duration_days: int = Field(365, ge=7, le=1825)
    plan: str = Field("pro", pattern="^(pro|enterprise)$")
    note: Optional[str] = Field(None, max_length=200)


class RedeemLicenseIn(BaseModel):
    code: str = Field(..., min_length=6, max_length=32)


class ActivateTenantIn(BaseModel):
    tenant_id: UUID
    plan: str = Field("pro", pattern="^(free|pro|enterprise)$")
    duration_days: int = Field(365, ge=1, le=1825)
    is_trial: bool = False
    send_email: bool = True


@router.get("/me")
def my_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tenant = db.get(Tenant, current_user.tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Organisation introuvable")
    return {
        "tenant_id": str(tenant.id),
        "plan": _effective_plan(tenant),
        "expires_at": tenant.plan_expires_at,
        "role": current_user.role,
    }


@router.post("/redeem")
def redeem_license_code(
    payload: RedeemLicenseIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permet à un client d'activer son abonnement avec un code unique acheté."""
    normalized = payload.code.strip().upper()
    # Verrouillage ligne FOR UPDATE pour empêcher une double utilisation concurrente
    lic = db.scalar(
        select(LicenseKey).where(LicenseKey.code == normalized).with_for_update()
    )
    if not lic or not lic.is_active:
        raise HTTPException(status_code=404, detail="Code d'activation invalide ou désactivé")
    if lic.redeemed_at is not None:
        raise HTTPException(status_code=409, detail="Ce code a déjà été utilisé")

    tenant = db.get(Tenant, current_user.tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Organisation introuvable")

    now = datetime.now(timezone.utc)
    base = tenant.plan_expires_at if (tenant.plan_expires_at and tenant.plan_expires_at > now) else now
    tenant.plan = lic.plan
    tenant.plan_expires_at = base + timedelta(days=lic.duration_days)
    lic.redeemed_by_tenant_id = tenant.id
    lic.redeemed_at = now
    db.commit()

    return {
        "status": "activated",
        "plan": tenant.plan,
        "expires_at": tenant.plan_expires_at,
    }


@router.post("/admin/generate-key")
def admin_generate_license(
    payload: GenerateLicenseIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Réservé au développeur : génère une clé prépayée unique (BaridiMob / CCP / terrain)."""
    prefix = "ADIC-ENT" if payload.plan == "enterprise" else "ADIC-PRO"
    code = _generate_code(prefix)
    lic = LicenseKey(
        code=code,
        plan=payload.plan,
        duration_days=payload.duration_days,
        created_by=admin.id,
        note=payload.note,
    )
    db.add(lic)
    db.commit()
    return {
        "code": lic.code,
        "plan": lic.plan,
        "duration_days": lic.duration_days,
        "note": lic.note,
    }


@router.get("/admin/keys")
def admin_list_keys(
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    rows: List[LicenseKey] = list(
        db.scalars(select(LicenseKey).order_by(LicenseKey.created_at.desc()).limit(100)).all()
    )
    return [
        {
            "id": str(r.id),
            "code": r.code,
            "plan": r.plan,
            "duration_days": r.duration_days,
            "is_active": r.is_active,
            "redeemed_at": r.redeemed_at,
            "note": r.note,
        }
        for r in rows
    ]


@router.get("/admin/tenants")
def admin_list_tenants(
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Liste tous les clients avec dates d'abonnement et statistiques d'usage (30 jours)."""
    tenants = list(db.scalars(select(Tenant).order_by(Tenant.created_at.desc()).limit(200)).all())
    users = list(db.scalars(select(User)).all())

    admin_user_by_tenant: dict[UUID, User] = {}
    total_seconds_by_tenant: dict[UUID, int] = {}
    last_login_by_tenant: dict[UUID, datetime] = {}
    last_ip_by_tenant: dict[UUID, str] = {}
    last_coords_by_tenant: dict[UUID, tuple[float | None, float | None, datetime | None]] = {}

    for u in users:
        total_seconds_by_tenant[u.tenant_id] = total_seconds_by_tenant.get(u.tenant_id, 0) + int(
            u.total_active_seconds or 0
        )
        if u.last_login_at:
            prev = last_login_by_tenant.get(u.tenant_id)
            if prev is None or u.last_login_at > prev:
                last_login_by_tenant[u.tenant_id] = u.last_login_at
                if u.last_login_ip:
                    last_ip_by_tenant[u.tenant_id] = u.last_login_ip
        elif u.last_login_ip and u.tenant_id not in last_ip_by_tenant:
            last_ip_by_tenant[u.tenant_id] = u.last_login_ip

        if u.last_latitude is not None and u.last_longitude is not None:
            prev_c = last_coords_by_tenant.get(u.tenant_id)
            if prev_c is None or (
                u.last_location_at and (prev_c[2] is None or u.last_location_at > prev_c[2])
            ):
                last_coords_by_tenant[u.tenant_id] = (
                    float(u.last_latitude),
                    float(u.last_longitude),
                    u.last_location_at,
                )

        if u.tenant_id not in admin_user_by_tenant or u.role in ("super_admin", "admin"):
            admin_user_by_tenant[u.tenant_id] = u

    since_30d = datetime.now(timezone.utc) - timedelta(days=30)
    counts_rows = db.execute(
        select(UserLoginEvent.tenant_id, func.count(UserLoginEvent.id))
        .where(UserLoginEvent.logged_in_at >= since_30d)
        .group_by(UserLoginEvent.tenant_id)
    ).all()
    logins_30d_by_tenant = {row[0]: int(row[1]) for row in counts_rows}

    rations_rows = db.execute(
        select(SavedRationSnapshot.tenant_id, func.count(SavedRationSnapshot.id))
        .group_by(SavedRationSnapshot.tenant_id)
    ).all()
    rations_count_by_tenant = {row[0]: int(row[1]) for row in rations_rows}

    return [
        {
            "tenant_id": str(t.id),
            "company_name": t.name,
            "contact_name": admin_user_by_tenant[t.id].full_name if t.id in admin_user_by_tenant else "—",
            "email": admin_user_by_tenant[t.id].email if t.id in admin_user_by_tenant else "—",
            "plan": t.plan,
            "effective_plan": _effective_plan(t),
            "started_at": t.plan_started_at,
            "expires_at": t.plan_expires_at,
            "last_login_at": last_login_by_tenant.get(t.id),
            "last_login_ip": last_ip_by_tenant.get(t.id),
            "last_latitude": last_coords_by_tenant[t.id][0] if t.id in last_coords_by_tenant else None,
            "last_longitude": last_coords_by_tenant[t.id][1] if t.id in last_coords_by_tenant else None,
            "last_location_at": last_coords_by_tenant[t.id][2] if t.id in last_coords_by_tenant else None,
            "total_active_seconds": total_seconds_by_tenant.get(t.id, 0),
            "logins_last_30d": logins_30d_by_tenant.get(t.id, 0),
            "saved_rations_count": rations_count_by_tenant.get(t.id, 0),
            "created_at": t.created_at,
        }
        for t in tenants
    ]


@router.post("/admin/activate-tenant")
def admin_activate_tenant(
    payload: ActivateTenantIn,
    background_tasks: BackgroundTasks,
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Activation manuelle 1 clic (Essai 7j / 1 mois / 6 mois / 1 an) + email de confirmation auto."""
    tenant = db.get(Tenant, payload.tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Client introuvable")

    now = datetime.now(timezone.utc)
    if payload.plan == "free":
        tenant.plan = "free"
        tenant.plan_started_at = None
        tenant.plan_expires_at = None
        email_queued = False
    else:
        tenant.plan = payload.plan
        tenant.plan_started_at = now
        expires_at = now + timedelta(days=payload.duration_days)
        tenant.plan_expires_at = expires_at
        email_queued = False

        if payload.send_email:
            recipient = db.scalar(
                select(User)
                .where(User.tenant_id == tenant.id, User.role != "super_admin")
                .order_by(User.created_at.asc())
            )
            if recipient:
                background_tasks.add_task(
                    send_activation_email,
                    to_email=recipient.email,
                    contact_name=recipient.full_name,
                    company_name=tenant.name,
                    plan=tenant.plan,
                    duration_days=payload.duration_days,
                    expires_at=expires_at,
                    is_trial=payload.is_trial,
                )
                email_queued = True

    db.commit()
    return {
        "tenant_id": str(tenant.id),
        "plan": tenant.plan,
        "is_trial": payload.is_trial,
        "duration_days": payload.duration_days if payload.plan != "free" else 0,
        "started_at": tenant.plan_started_at,
        "expires_at": tenant.plan_expires_at,
        "email_queued": email_queued,
    }


@router.post("/admin/send-reminders")
def admin_send_expiry_reminders(
    background_tasks: BackgroundTasks,
    days_before: int = 7,
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """
    Déclenche les emails de rappel pour les comptes PRO expirant dans <= days_before jours.
    Idéal pour un cron quotidien sur le VPS (ex: J-7 et J-2).
    """
    now = datetime.now(timezone.utc)
    limit = now + timedelta(days=days_before)
    expiring = list(
        db.scalars(
            select(Tenant).where(
                Tenant.plan.in_(("pro", "enterprise")),
                Tenant.plan_expires_at.is_not(None),
                Tenant.plan_expires_at > now,
                Tenant.plan_expires_at <= limit,
            )
        ).all()
    )
    queued = 0
    for tenant in expiring:
        recipient = db.scalar(
            select(User)
            .where(User.tenant_id == tenant.id, User.role != "super_admin")
            .order_by(User.created_at.asc())
        )
        if not recipient or not tenant.plan_expires_at:
            continue
        days_left = max(1, (tenant.plan_expires_at - now).days)
        background_tasks.add_task(
            send_expiry_reminder_email,
            to_email=recipient.email,
            contact_name=recipient.full_name,
            company_name=tenant.name,
            days_left=days_left,
            expires_at=tenant.plan_expires_at,
        )
        queued += 1
    return {"checked": len(expiring), "reminders_queued": queued}
