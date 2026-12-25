from __future__ import annotations

from dataclasses import asdict
from decimal import Decimal
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_tenant_db
from app.db.models import AnimalGroup, User
from app.schemas.api import AnimalGroupIn, AnimalGroupOut
from app.services.nutrition.engine import (
    AnimalProfile,
    LactationStage,
    Species,
    calculate_requirements,
)

router = APIRouter(prefix="/animal-groups", tags=["Animal Groups"])


def _compute(payload: AnimalGroupIn) -> dict:
    profile = AnimalProfile(
        name=payload.name,
        species=Species(payload.species),
        head_count=payload.head_count,
        live_weight_kg=payload.live_weight_kg,
        activity_factor=payload.activity_factor,
        parity_multiparous=payload.parity_multiparous,
        milk_yield_l=payload.milk_yield_l,
        fat_g_l=payload.fat_g_l,
        protein_g_l=payload.protein_g_l,
        lactation_stage=LactationStage(payload.lactation_stage),
        target_adg_g=payload.target_adg_g,
    )
    return asdict(calculate_requirements(profile))


def _to_out(g: AnimalGroup) -> AnimalGroupOut:
    return AnimalGroupOut(
        id=g.id,
        farm_id=g.farm_id,
        name=g.name,
        species=g.species,  # type: ignore[arg-type]
        head_count=g.head_count,
        live_weight_kg=float(g.live_weight_kg),
        parity_multiparous=g.parity_multiparous,
        milk_yield_l=float(g.milk_yield_l),
        fat_g_l=float(g.fat_g_l),
        protein_g_l=float(g.protein_g_l),
        lactation_stage=g.lactation_stage,  # type: ignore[arg-type]
        target_adg_g=float(g.target_adg_g),
        activity_factor=float(g.activity_factor),
        computed_requirements=g.computed_requirements or {},
    )


@router.get("", response_model=List[AnimalGroupOut])
def list_groups(db: Session = Depends(get_tenant_db)):
    groups = db.scalars(select(AnimalGroup).order_by(AnimalGroup.name)).all()
    return [_to_out(g) for g in groups]


@router.post("", response_model=AnimalGroupOut, status_code=status.HTTP_201_CREATED)
def create_group(
    payload: AnimalGroupIn,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    reqs = _compute(payload)
    group = AnimalGroup(
        tenant_id=current_user.tenant_id,
        farm_id=payload.farm_id,
        name=payload.name,
        species=payload.species,
        head_count=payload.head_count,
        live_weight_kg=Decimal(str(payload.live_weight_kg)),
        parity_multiparous=payload.parity_multiparous,
        milk_yield_l=Decimal(str(payload.milk_yield_l)),
        fat_g_l=Decimal(str(payload.fat_g_l)),
        protein_g_l=Decimal(str(payload.protein_g_l)),
        lactation_stage=payload.lactation_stage,
        target_adg_g=Decimal(str(payload.target_adg_g)),
        activity_factor=Decimal(str(payload.activity_factor)),
        computed_requirements=reqs,
    )
    db.add(group)
    db.flush()
    return _to_out(group)


@router.post("/preview-requirements")
def preview_requirements(payload: AnimalGroupIn):
    """Calcul instantané des besoins INRA sans sauvegarde en base."""
    return _compute(payload)


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_group(group_id: UUID, db: Session = Depends(get_tenant_db)):
    group = db.get(AnimalGroup, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Lot animal introuvable")
    db.delete(group)
