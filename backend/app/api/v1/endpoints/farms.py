from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_tenant_db
from app.db.models import Farm, User
from app.schemas.api import FarmIn, FarmOut

router = APIRouter(prefix="/farms", tags=["Farms"])


@router.get("", response_model=List[FarmOut])
def list_farms(db: Session = Depends(get_tenant_db)):
    farms = db.scalars(select(Farm).order_by(Farm.name)).all()
    return [
        FarmOut(
            id=f.id, name=f.name, region=f.region,
            contact_name=f.contact_name, contact_phone=f.contact_phone,
        )
        for f in farms
    ]


@router.post("", response_model=FarmOut, status_code=status.HTTP_201_CREATED)
def create_farm(
    payload: FarmIn,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    farm = Farm(tenant_id=current_user.tenant_id, **payload.model_dump())
    db.add(farm)
    db.flush()
    return FarmOut(
        id=farm.id, name=farm.name, region=farm.region,
        contact_name=farm.contact_name, contact_phone=farm.contact_phone,
    )


@router.delete("/{farm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_farm(farm_id: UUID, db: Session = Depends(get_tenant_db)):
    farm = db.get(Farm, farm_id)
    if not farm:
        raise HTTPException(status_code=404, detail="Élevage introuvable")
    db.delete(farm)
