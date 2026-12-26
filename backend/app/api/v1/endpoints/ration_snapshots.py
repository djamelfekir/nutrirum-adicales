from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.v1.endpoints.subscriptions import require_super_admin
from app.core.deps import get_current_user, get_db
from app.db.models import SavedRationSnapshot, Tenant, User

router = APIRouter(prefix="/ration-snapshots", tags=["Ration Snapshots"])


class RationSnapshotCreateIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    farm_name: Optional[str] = Field(default=None, max_length=255)
    standard: str = Field(default="INRA", max_length=16)
    mode: str = Field(default="manual", max_length=24)
    head_count: int = Field(default=1, ge=1)
    cost_per_head_day: float = 0.0
    cost_per_liter_milk: Optional[float] = None
    iofc_per_head_day: Optional[float] = None
    total_dm_kg: float = 0.0
    total_as_fed_kg: float = 0.0
    profile_json: Dict[str, Any] = Field(default_factory=dict)
    quantities_json: Dict[str, Any] = Field(default_factory=dict)
    prices_json: Optional[Dict[str, Any]] = None
    requirements_json: Optional[Dict[str, Any]] = None
    evaluation_json: Optional[Dict[str, Any]] = None
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)


def _serialize(row: SavedRationSnapshot, company_name: Optional[str] = None) -> Dict[str, Any]:
    return {
        "id": str(row.id),
        "tenant_id": str(row.tenant_id),
        "company_name": company_name,
        "user_email": row.user_email,
        "user_name": row.user_name,
        "name": row.name,
        "farm_name": row.farm_name,
        "standard": row.standard,
        "mode": row.mode,
        "head_count": row.head_count,
        "cost_per_head_day": float(row.cost_per_head_day or 0),
        "cost_per_liter_milk": float(row.cost_per_liter_milk) if row.cost_per_liter_milk is not None else None,
        "iofc_per_head_day": float(row.iofc_per_head_day) if row.iofc_per_head_day is not None else None,
        "total_dm_kg": float(row.total_dm_kg or 0),
        "total_as_fed_kg": float(row.total_as_fed_kg or 0),
        "profile_json": row.profile_json or {},
        "quantities_json": row.quantities_json or {},
        "prices_json": row.prices_json or {},
        "requirements_json": row.requirements_json or {},
        "evaluation_json": row.evaluation_json or {},
        "latitude": float(row.latitude) if row.latitude is not None else None,
        "longitude": float(row.longitude) if row.longitude is not None else None,
        "location_at": row.location_at.isoformat() if row.location_at else None,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.get("/me")
def list_my_ration_snapshots(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Liste les rations sauvegardées du client connecté (synchro multi-appareils)."""
    rows = db.scalars(
        select(SavedRationSnapshot)
        .where(SavedRationSnapshot.tenant_id == user.tenant_id)
        .order_by(SavedRationSnapshot.created_at.desc())
        .limit(100)
    ).all()
    return [_serialize(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_ration_snapshot(
    payload: RationSnapshotCreateIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Sauvegarde une ration complète (simulation ou optimisation) côté serveur PostgreSQL avec position GPS."""
    now = datetime.now(timezone.utc)
    lat_val: Optional[Decimal] = None
    lon_val: Optional[Decimal] = None
    loc_at: Optional[datetime] = None

    if payload.latitude is not None and payload.longitude is not None:
        lat_val = Decimal(f"{payload.latitude:.6f}")
        lon_val = Decimal(f"{payload.longitude:.6f}")
        loc_at = now
        user.last_latitude = lat_val
        user.last_longitude = lon_val
        user.last_location_at = now
    elif user.last_latitude is not None and user.last_longitude is not None:
        lat_val = user.last_latitude
        lon_val = user.last_longitude
        loc_at = user.last_location_at

    row = SavedRationSnapshot(
        tenant_id=user.tenant_id,
        user_id=user.id,
        user_email=user.email,
        user_name=user.full_name,
        name=payload.name.strip()[:255],
        farm_name=(payload.farm_name or "").strip()[:255] or None,
        standard="FEDNA" if payload.standard.upper() == "FEDNA" else "INRA",
        mode="optimize" if payload.mode == "optimize" else "manual",
        head_count=max(1, int(payload.head_count)),
        cost_per_head_day=Decimal(str(round(float(payload.cost_per_head_day or 0), 2))),
        cost_per_liter_milk=(
            Decimal(str(round(float(payload.cost_per_liter_milk), 2)))
            if payload.cost_per_liter_milk is not None
            else None
        ),
        iofc_per_head_day=(
            Decimal(str(round(float(payload.iofc_per_head_day), 2)))
            if payload.iofc_per_head_day is not None
            else None
        ),
        total_dm_kg=Decimal(str(round(float(payload.total_dm_kg or 0), 3))),
        total_as_fed_kg=Decimal(str(round(float(payload.total_as_fed_kg or 0), 3))),
        profile_json=payload.profile_json,
        quantities_json=payload.quantities_json,
        prices_json=payload.prices_json,
        requirements_json=payload.requirements_json,
        evaluation_json=payload.evaluation_json,
        latitude=lat_val,
        longitude=lon_val,
        location_at=loc_at,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize(row)


@router.delete("/{snapshot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ration_snapshot(
    snapshot_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Supprime une ration sauvegardée (propriétaire ou super_admin)."""
    row = db.get(SavedRationSnapshot, snapshot_id)
    if not row:
        raise HTTPException(status_code=404, detail="Ration introuvable")
    if row.tenant_id != user.tenant_id and user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Accès refusé")
    db.delete(row)
    db.commit()


@router.get("/admin/tenants/{tenant_id}")
def admin_list_tenant_ration_snapshots(
    tenant_id: UUID,
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : consulte toutes les formules et optimisations d'un abonné."""
    tenant = db.get(Tenant, tenant_id)
    if not tenant:
        raise HTTPException(status_code=404, detail="Client introuvable")
    rows = db.scalars(
        select(SavedRationSnapshot)
        .where(SavedRationSnapshot.tenant_id == tenant_id)
        .order_by(SavedRationSnapshot.created_at.desc())
        .limit(200)
    ).all()
    return [_serialize(r, company_name=tenant.name) for r in rows]


@router.get("/admin/all")
def admin_list_all_ration_snapshots(
    search: Optional[str] = Query(default=None, max_length=120),
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : consulte les dernières formules de tous les abonnés."""
    stmt = (
        select(SavedRationSnapshot, Tenant.name)
        .join(Tenant, Tenant.id == SavedRationSnapshot.tenant_id)
        .order_by(SavedRationSnapshot.created_at.desc())
        .limit(200)
    )
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                SavedRationSnapshot.name.ilike(pattern),
                SavedRationSnapshot.farm_name.ilike(pattern),
                SavedRationSnapshot.user_email.ilike(pattern),
                Tenant.name.ilike(pattern),
            )
        )
    results = db.execute(stmt).all()
    return [_serialize(row, company_name=comp) for row, comp in results]
