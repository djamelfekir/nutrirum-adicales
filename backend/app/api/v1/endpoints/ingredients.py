from __future__ import annotations

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.endpoints.subscriptions import require_super_admin
from app.core.deps import get_current_user, get_db, get_tenant_db
from app.db.models import GlobalCustomIngredient, Ingredient, TenantIngredientPrice, User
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


# ============================================================
# Matières premières globales ajoutées par le Super Admin (Admin / Dev)
# ============================================================


class GlobalCustomIngredientIn(BaseModel):
    code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=150)
    category: str = Field(default="concentrate", max_length=30)
    dm_pct: float = Field(default=88.0, gt=0, le=100)
    ufl: float = Field(default=0.0, ge=0)
    ufv: float = Field(default=0.0, ge=0)
    pdin_g: float = Field(default=0.0, ge=0)
    pdie_g: float = Field(default=0.0, ge=0)
    uel: float = Field(default=0.0, ge=0)
    ueb: float = Field(default=0.0, ge=0)
    uem: float = Field(default=0.0, ge=0)
    crude_fiber_pct: float = Field(default=0.0, ge=0)
    ndf_pct: float = Field(default=0.0, ge=0)
    adf_pct: float = Field(default=0.0, ge=0)
    starch_pct: float = Field(default=0.0, ge=0)
    fedna_enl_mcal: float = Field(default=0.0, ge=0)
    fedna_em_mcal: float = Field(default=0.0, ge=0)
    fedna_pb_g: float = Field(default=0.0, ge=0)
    fedna_pdia_g: float = Field(default=0.0, ge=0)
    ca_g: float = Field(default=0.0, ge=0)
    p_g: float = Field(default=0.0, ge=0)
    ee_pct: float = Field(default=0.0, ge=0)
    sugars_pct: float = Field(default=0.0, ge=0)
    na_g: float = Field(default=0.0, ge=0)
    k_g: float = Field(default=0.0, ge=0)
    cl_g: float = Field(default=0.0, ge=0)
    s_g: float = Field(default=0.0, ge=0)
    price_dzd_kg: float = Field(default=0.0, ge=0)
    verification_status: str = Field(default="pending", max_length=20)
    verified_at: Optional[str] = Field(default=None, max_length=40)
    source_note: Optional[str] = Field(default=None, max_length=500)


def _serialize_global_custom(row: GlobalCustomIngredient) -> Dict[str, object]:
    return {
        "id": str(row.id),
        "code": row.code,
        "name": row.name,
        "category": row.category,
        "is_global": False,
        "dm_pct": float(row.dm_pct),
        "ufl": float(row.ufl),
        "ufv": float(row.ufv),
        "pdin_g": float(row.pdin_g),
        "pdie_g": float(row.pdie_g),
        "uel": float(row.uel),
        "ueb": float(row.ueb),
        "uem": float(row.uem),
        "crude_fiber_pct": float(row.crude_fiber_pct),
        "ndf_pct": float(row.ndf_pct),
        "adf_pct": float(row.adf_pct),
        "starch_pct": float(row.starch_pct),
        "fedna_enl_mcal": float(row.fedna_enl_mcal),
        "fedna_em_mcal": float(row.fedna_em_mcal),
        "fedna_pb_g": float(row.fedna_pb_g),
        "fedna_pdia_g": float(row.fedna_pdia_g),
        "ca_g": float(row.ca_g),
        "p_g": float(row.p_g),
        "ee_pct": float(row.ee_pct),
        "sugars_pct": float(row.sugars_pct),
        "na_g": float(row.na_g),
        "k_g": float(row.k_g),
        "cl_g": float(row.cl_g),
        "s_g": float(row.s_g),
        "price_dzd_kg": float(row.price_dzd_kg),
        "verification_status": row.verification_status,
        "verified_at": row.verified_at,
        "source_note": row.source_note,
    }


def _apply_global_custom_fields(row: GlobalCustomIngredient, payload: GlobalCustomIngredientIn) -> None:
    allowed_cats = {"forage", "concentrate", "byproduct", "mineral_cmv", "urea_additive"}
    row.name = payload.name.strip()[:150]
    row.category = payload.category if payload.category in allowed_cats else "concentrate"
    row.dm_pct = Decimal(str(payload.dm_pct))
    row.ufl = Decimal(str(payload.ufl))
    row.ufv = Decimal(str(payload.ufv))
    row.pdin_g = Decimal(str(payload.pdin_g))
    row.pdie_g = Decimal(str(payload.pdie_g))
    row.uel = Decimal(str(payload.uel))
    row.ueb = Decimal(str(payload.ueb))
    row.uem = Decimal(str(payload.uem))
    row.crude_fiber_pct = Decimal(str(payload.crude_fiber_pct))
    row.ndf_pct = Decimal(str(payload.ndf_pct))
    row.adf_pct = Decimal(str(payload.adf_pct))
    row.starch_pct = Decimal(str(payload.starch_pct))
    row.fedna_enl_mcal = Decimal(str(payload.fedna_enl_mcal))
    row.fedna_em_mcal = Decimal(str(payload.fedna_em_mcal))
    row.fedna_pb_g = Decimal(str(payload.fedna_pb_g))
    row.fedna_pdia_g = Decimal(str(payload.fedna_pdia_g))
    row.ca_g = Decimal(str(payload.ca_g))
    row.p_g = Decimal(str(payload.p_g))
    row.ee_pct = Decimal(str(payload.ee_pct))
    row.sugars_pct = Decimal(str(payload.sugars_pct))
    row.na_g = Decimal(str(payload.na_g))
    row.k_g = Decimal(str(payload.k_g))
    row.cl_g = Decimal(str(payload.cl_g))
    row.s_g = Decimal(str(payload.s_g))
    row.price_dzd_kg = Decimal(str(payload.price_dzd_kg))
    row.verification_status = "verified" if payload.verification_status == "verified" else "pending"
    row.verified_at = payload.verified_at
    row.source_note = (payload.source_note or "").strip()[:500] or None
    row.updated_at = datetime.now(timezone.utc)


@router.get("/global-custom")
def list_global_custom_ingredients(db: Session = Depends(get_db)):
    """Liste les matières premières globales ajoutées par le Super Admin (accessibles à tous)."""
    rows = db.scalars(
        select(GlobalCustomIngredient).order_by(GlobalCustomIngredient.created_at.desc())
    ).all()
    return [_serialize_global_custom(r) for r in rows]


@router.post("/global-custom", status_code=status.HTTP_201_CREATED)
def create_global_custom_ingredient(
    payload: GlobalCustomIngredientIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : ajoute une nouvelle matière première globale visible par tous les utilisateurs."""
    normalized_code = payload.code.strip().upper().replace(" ", "_")[:50]
    if not normalized_code:
        raise HTTPException(status_code=400, detail="Code matière première invalide")
    existing = db.scalar(
        select(GlobalCustomIngredient).where(GlobalCustomIngredient.code == normalized_code)
    )
    if existing:
        raise HTTPException(status_code=409, detail=f"Le code « {normalized_code} » existe déjà.")
    row = GlobalCustomIngredient(code=normalized_code, created_by=admin.id)
    _apply_global_custom_fields(row, payload)
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize_global_custom(row)


@router.post("/global-custom/bulk")
def bulk_upsert_global_custom_ingredients(
    items: List[GlobalCustomIngredientIn],
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : importe / met à jour un catalogue complet en 1 seule transaction atomique."""
    if not items:
        return {"upserted": 0}
    codes = [p.code.strip().upper().replace(" ", "_")[:50] for p in items if p.code.strip()]
    existing_rows = {
        r.code: r
        for r in db.scalars(
            select(GlobalCustomIngredient).where(GlobalCustomIngredient.code.in_(codes))
        ).all()
    }
    count = 0
    for payload in items:
        normalized_code = payload.code.strip().upper().replace(" ", "_")[:50]
        if not normalized_code:
            continue
        row = existing_rows.get(normalized_code)
        if not row:
            row = GlobalCustomIngredient(code=normalized_code, created_by=admin.id)
            db.add(row)
            existing_rows[normalized_code] = row
        _apply_global_custom_fields(row, payload)
        count += 1
    db.commit()
    return {"upserted": count}


@router.put("/global-custom/{code}")
def update_global_custom_ingredient(
    code: str,
    payload: GlobalCustomIngredientIn,
    admin: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : met à jour (ou enregistre si absent) une matière première globale / correction."""
    normalized_code = code.strip().upper().replace(" ", "_")[:50]
    row = db.scalar(
        select(GlobalCustomIngredient).where(GlobalCustomIngredient.code == normalized_code)
    )
    if not row:
        row = GlobalCustomIngredient(code=normalized_code, created_by=admin.id)
        db.add(row)
    _apply_global_custom_fields(row, payload)
    db.commit()
    db.refresh(row)
    return _serialize_global_custom(row)


@router.delete("/global-custom/{code}", status_code=status.HTTP_204_NO_CONTENT)
def delete_global_custom_ingredient(
    code: str,
    _: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    """Super Admin : supprime une matière première globale ajoutée manuellement."""
    normalized_code = code.strip().upper()
    row = db.scalar(
        select(GlobalCustomIngredient).where(GlobalCustomIngredient.code == normalized_code)
    )
    if not row:
        raise HTTPException(status_code=404, detail="Matière première introuvable")
    db.delete(row)
    db.commit()
