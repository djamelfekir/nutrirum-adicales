from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_tenant_db
from app.db.models import Ingredient, TenantIngredientPrice, User
from app.schemas.api import (
    BulkPriceUpdateIn,
    IngredientCreateIn,
    IngredientDuplicateIn,
    IngredientOut,
)

router = APIRouter(prefix="/ingredients", tags=["Ingredients"])

_PRICE_DIVISOR = {"kg": Decimal("1"), "quintal": Decimal("100"), "ton": Decimal("1000")}


def load_latest_prices(
    db: Session,
    tenant_id: UUID,
    ingredient_ids: List[UUID] | None = None,
) -> Dict[UUID, TenantIngredientPrice]:
    stmt = (
        select(TenantIngredientPrice)
        .where(TenantIngredientPrice.tenant_id == tenant_id)
        .distinct(TenantIngredientPrice.ingredient_id)
        .order_by(
            TenantIngredientPrice.ingredient_id,
            TenantIngredientPrice.effective_from.desc(),
            TenantIngredientPrice.created_at.desc(),
        )
    )
    if ingredient_ids:
        stmt = stmt.where(TenantIngredientPrice.ingredient_id.in_(ingredient_ids))
    return {row.ingredient_id: row for row in db.scalars(stmt).all()}


def _to_out(ing: Ingredient, price_row: TenantIngredientPrice | None) -> IngredientOut:
    price = float(price_row.price_per_kg_as_fed) if price_row else float(ing.reference_price_dzd_kg)
    return IngredientOut(
        id=ing.id,
        code=ing.code,
        name=ing.name,
        category=ing.category,
        is_global=ing.is_global,
        dm_pct=float(ing.dm_pct),
        ufl=float(ing.ufl),
        ufv=float(ing.ufv),
        pdin_g=float(ing.pdin_g),
        pdie_g=float(ing.pdie_g),
        uel=float(ing.uel),
        ueb=float(ing.ueb),
        uem=float(ing.uem),
        crude_fiber_pct=float(ing.crude_fiber_pct),
        ndf_pct=float(ing.ndf_pct),
        starch_pct=float(ing.starch_pct),
        ca_g=float(ing.ca_g),
        p_g=float(ing.p_g),
        current_price_dzd_kg=price,
        price_effective_from=price_row.effective_from if price_row else None,
    )


@router.get("", response_model=List[IngredientOut])
def list_ingredients(
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    ingredients = db.scalars(select(Ingredient).order_by(Ingredient.category, Ingredient.name)).all()
    prices = load_latest_prices(db, current_user.tenant_id)
    return [_to_out(ing, prices.get(ing.id)) for ing in ingredients]


@router.post("", response_model=IngredientOut, status_code=status.HTTP_201_CREATED)
def create_ingredient(
    payload: IngredientCreateIn,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    ing = Ingredient(
        tenant_id=current_user.tenant_id,
        is_global=False,
        code=payload.code.upper(),
        name=payload.name,
        category=payload.category,
        dm_pct=Decimal(str(payload.dm_pct)),
        ufl=Decimal(str(payload.ufl)),
        ufv=Decimal(str(payload.ufv)),
        pdin_g=Decimal(str(payload.pdin_g)),
        pdie_g=Decimal(str(payload.pdie_g)),
        uel=Decimal(str(payload.uel)),
        ueb=Decimal(str(payload.ueb)),
        uem=Decimal(str(payload.uem)),
        crude_fiber_pct=Decimal(str(payload.crude_fiber_pct)),
        ndf_pct=Decimal(str(payload.ndf_pct)),
        starch_pct=Decimal(str(payload.starch_pct)),
        ca_g=Decimal(str(payload.ca_g)),
        p_g=Decimal(str(payload.p_g)),
        reference_price_dzd_kg=Decimal(str(payload.price_dzd_kg)),
    )
    db.add(ing)
    db.flush()

    price_row = None
    if payload.price_dzd_kg > 0:
        price_row = TenantIngredientPrice(
            tenant_id=current_user.tenant_id,
            ingredient_id=ing.id,
            price_per_kg_as_fed=Decimal(str(payload.price_dzd_kg)),
            effective_from=date.today(),
            updated_by=current_user.id,
        )
        db.add(price_row)
    return _to_out(ing, price_row)


@router.post("/{ingredient_id}/duplicate", response_model=IngredientOut, status_code=status.HTTP_201_CREATED)
def duplicate_ingredient(
    ingredient_id: UUID,
    payload: IngredientDuplicateIn,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    src = db.get(Ingredient, ingredient_id)
    if not src:
        raise HTTPException(status_code=404, detail="Ingrédient source introuvable")

    clone = Ingredient(
        tenant_id=current_user.tenant_id,
        is_global=False,
        source_ingredient_id=src.id,
        code=payload.new_code.upper(),
        name=payload.new_name,
        category=src.category,
        inra_ref_code=src.inra_ref_code,
        dm_pct=Decimal(str(payload.dm_pct)) if payload.dm_pct is not None else src.dm_pct,
        ufl=Decimal(str(payload.ufl)) if payload.ufl is not None else src.ufl,
        ufv=src.ufv,
        pdin_g=Decimal(str(payload.pdin_g)) if payload.pdin_g is not None else src.pdin_g,
        pdie_g=Decimal(str(payload.pdie_g)) if payload.pdie_g is not None else src.pdie_g,
        uel=src.uel, ueb=src.ueb, uem=src.uem,
        crude_fiber_pct=src.crude_fiber_pct,
        ndf_pct=src.ndf_pct,
        starch_pct=src.starch_pct,
        ca_g=src.ca_g, p_g=src.p_g,
        default_max_pct_dm=src.default_max_pct_dm,
        default_max_as_fed_kg=src.default_max_as_fed_kg,
        reference_price_dzd_kg=src.reference_price_dzd_kg,
    )
    db.add(clone)
    db.flush()

    src_prices = load_latest_prices(db, current_user.tenant_id, [src.id])
    price_val = src_prices[src.id].price_per_kg_as_fed if src.id in src_prices else src.reference_price_dzd_kg
    price_row = None
    if price_val > 0:
        price_row = TenantIngredientPrice(
            tenant_id=current_user.tenant_id,
            ingredient_id=clone.id,
            price_per_kg_as_fed=price_val,
            effective_from=date.today(),
            updated_by=current_user.id,
        )
        db.add(price_row)
    return _to_out(clone, price_row)


@router.post("/bulk-prices", status_code=status.HTTP_200_OK)
def bulk_update_prices(
    payload: BulkPriceUpdateIn,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    requested_ids = {item.ingredient_id for item in payload.items}
    valid_ids = set(db.scalars(select(Ingredient.id).where(Ingredient.id.in_(requested_ids))).all())
    missing = requested_ids - valid_ids
    if missing:
        raise HTTPException(
            status_code=404,
            detail=f"Ingrédients introuvables ou non autorisés: {[str(x) for x in missing]}",
        )

    today = date.today()
    rows = [
        TenantIngredientPrice(
            tenant_id=current_user.tenant_id,
            ingredient_id=item.ingredient_id,
            price_per_kg_as_fed=(Decimal(str(item.price)) / _PRICE_DIVISOR[item.unit]).quantize(Decimal("0.0001")),
            effective_from=item.effective_from or today,
            updated_by=current_user.id,
        )
        for item in payload.items
    ]
    db.add_all(rows)
    return {"updated_count": len(rows), "currency": "DZD"}
