from __future__ import annotations

from dataclasses import asdict
from decimal import Decimal
from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.endpoints.ingredients import load_latest_prices
from app.core.deps import get_current_user, get_tenant_db
from app.db.models import AnimalGroup, Ingredient, Ration, RationItem, User
from app.schemas.api import (
    OptimizationRequest,
    RationResponse,
    RationSummaryOut,
    SimulationRequest,
)
from app.services.nutrition.engine import (
    AnimalProfile,
    Ingredient as DomainIngredient,
    IngredientConstraint,
    LactationStage,
    RationEvaluation,
    Species,
    calculate_requirements,
    evaluate_ration,
    optimize_ration,
)

router = APIRouter(prefix="/rations", tags=["Rations"])


def _to_profile(group: AnimalGroup) -> AnimalProfile:
    return AnimalProfile(
        name=group.name,
        species=Species(group.species),
        head_count=group.head_count,
        live_weight_kg=float(group.live_weight_kg),
        activity_factor=float(group.activity_factor),
        parity_multiparous=group.parity_multiparous,
        milk_yield_l=float(group.milk_yield_l),
        fat_g_l=float(group.fat_g_l),
        protein_g_l=float(group.protein_g_l),
        lactation_stage=LactationStage(group.lactation_stage),
        target_adg_g=float(group.target_adg_g),
    )


def _load_domain_ingredients(
    db: Session,
    tenant_id: UUID,
    ids: List[UUID],
) -> tuple[list[DomainIngredient], Dict[str, Ingredient], Dict[str, Decimal]]:
    db_ings = db.scalars(select(Ingredient).where(Ingredient.id.in_(ids))).all()
    if len(db_ings) != len(set(ids)):
        raise HTTPException(status_code=404, detail="Un ou plusieurs ingrédients sont introuvables")

    prices = load_latest_prices(db, tenant_id, [i.id for i in db_ings])
    domain_list: list[DomainIngredient] = []
    by_code: Dict[str, Ingredient] = {}
    price_by_code: Dict[str, Decimal] = {}

    for i in db_ings:
        p = prices[i.id].price_per_kg_as_fed if i.id in prices else i.reference_price_dzd_kg
        by_code[i.code] = i
        price_by_code[i.code] = p
        domain_list.append(
            DomainIngredient(
                code=i.code,
                name=i.name,
                category=i.category,  # type: ignore[arg-type]
                dm_pct=float(i.dm_pct),
                price_per_kg_as_fed=float(p),
                ufl=float(i.ufl),
                ufv=float(i.ufv),
                pdin_g=float(i.pdin_g),
                pdie_g=float(i.pdie_g),
                uel=float(i.uel),
                ueb=float(i.ueb),
                uem=float(i.uem),
                crude_fiber_pct=float(i.crude_fiber_pct),
                ndf_pct=float(i.ndf_pct),
                starch_pct=float(i.starch_pct),
                ca_g=float(i.ca_g),
                p_g=float(i.p_g),
            )
        )
    return domain_list, by_code, price_by_code


def _persist_ration(
    db: Session,
    *,
    tenant_id: UUID,
    user_id: UUID,
    group_id: UUID,
    name: str,
    mode: str,
    solver_status: str,
    reqs_dict: dict,
    ev: RationEvaluation,
    by_code: Dict[str, Ingredient],
    price_by_code: Dict[str, Decimal],
) -> UUID:
    ration = Ration(
        tenant_id=tenant_id,
        animal_group_id=group_id,
        created_by=user_id,
        name=name,
        mode=mode,
        status="draft",
        solver_status=solver_status,
        total_as_fed_kg=Decimal(str(ev.total_as_fed_kg)),
        total_dm_kg=Decimal(str(ev.total_dm_kg)),
        cost_per_head_day=Decimal(str(round(ev.cost_per_head_day, 2))),
        cost_per_liter_milk=(
            Decimal(str(round(ev.cost_per_liter_milk, 2)))
            if ev.cost_per_liter_milk is not None else None
        ),
        currency_snapshot="DZD",
        requirements_snapshot=reqs_dict,
        nutritional_summary=asdict(ev),
        alerts=[asdict(a) for a in ev.alerts],
    )
    db.add(ration)
    db.flush()

    for line in ev.lines:
        db.add(
            RationItem(
                tenant_id=tenant_id,
                ration_id=ration.id,
                ingredient_id=by_code[line.code].id,
                qty_as_fed_kg=Decimal(str(line.qty_as_fed_kg)),
                qty_dm_kg=Decimal(str(line.qty_dm_kg)),
                pct_dm=Decimal(str(line.pct_dm)),
                unit_price_snapshot=price_by_code[line.code],
            )
        )
    return ration.id


@router.get("", response_model=List[RationSummaryOut])
def list_rations(db: Session = Depends(get_tenant_db)):
    rows = db.scalars(select(Ration).order_by(Ration.created_at.desc()).limit(50)).all()
    return [
        RationSummaryOut(
            id=r.id,
            name=r.name,
            mode=r.mode,
            solver_status=r.solver_status,
            total_as_fed_kg=float(r.total_as_fed_kg) if r.total_as_fed_kg is not None else None,
            total_dm_kg=float(r.total_dm_kg) if r.total_dm_kg is not None else None,
            cost_per_head_day=float(r.cost_per_head_day) if r.cost_per_head_day is not None else None,
            cost_per_liter_milk=float(r.cost_per_liter_milk) if r.cost_per_liter_milk is not None else None,
            currency_snapshot=r.currency_snapshot,
            created_at=r.created_at,
        )
        for r in rows
    ]


class RenameRationIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)


@router.patch("/{ration_id}")
def rename_ration(
    ration_id: UUID,
    payload: RenameRationIn,
    db: Session = Depends(get_tenant_db),
):
    ration = db.get(Ration, ration_id)
    if not ration:
        raise HTTPException(status_code=404, detail="Ration introuvable")
    ration.name = payload.name.strip()
    return {"id": str(ration.id), "name": ration.name}


@router.delete("/{ration_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ration(ration_id: UUID, db: Session = Depends(get_tenant_db)):
    ration = db.get(Ration, ration_id)
    if not ration:
        raise HTTPException(status_code=404, detail="Ration introuvable")
    db.delete(ration)


@router.post("/simulate", response_model=RationResponse)
def simulate_ration_endpoint(
    payload: SimulationRequest,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    group = db.get(AnimalGroup, payload.animal_group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Lot animal introuvable")

    ids = [line.ingredient_id for line in payload.items]
    domain_ings, by_code, price_by_code = _load_domain_ingredients(db, current_user.tenant_id, ids)
    id_to_code = {ing.id: code for code, ing in by_code.items()}

    qty_map = {id_to_code[line.ingredient_id]: line.qty_as_fed_kg for line in payload.items}
    profile = _to_profile(group)
    reqs = calculate_requirements(profile)
    ev = evaluate_ration(
        profile=profile,
        requirements=reqs,
        ingredients=domain_ings,
        as_fed_quantities_kg=qty_map,
        substitution_rate=payload.substitution_rate,
    )

    reqs_dict = asdict(reqs)
    ration_id = None
    if payload.save:
        ration_id = _persist_ration(
            db,
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            group_id=group.id,
            name=payload.name,
            mode="manual",
            solver_status="Manual",
            reqs_dict=reqs_dict,
            ev=ev,
            by_code=by_code,
            price_by_code=price_by_code,
        )

    return RationResponse(
        ration_id=ration_id,
        currency="DZD",
        solver_status="Manual",
        is_optimal=True,
        message="Simulation calculée.",
        requirements=reqs_dict,
        evaluation=asdict(ev),
    )


@router.post("/optimize", response_model=RationResponse)
def optimize_ration_endpoint(
    payload: OptimizationRequest,
    db: Session = Depends(get_tenant_db),
    current_user: User = Depends(get_current_user),
):
    group = db.get(AnimalGroup, payload.animal_group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Lot animal introuvable")

    domain_ings, by_code, price_by_code = _load_domain_ingredients(
        db, current_user.tenant_id, payload.ingredient_ids
    )
    id_to_code = {ing.id: code for code, ing in by_code.items()}

    constraints = [
        IngredientConstraint(
            ingredient_code=id_to_code[c.ingredient_id],
            min_value=c.min_value,
            max_value=c.max_value,
            unit=c.unit,
        )
        for c in payload.constraints
        if c.ingredient_id in id_to_code
    ]

    profile = _to_profile(group)
    reqs = calculate_requirements(profile)
    reqs_dict = asdict(reqs)
    result = optimize_ration(
        profile=profile,
        requirements=reqs,
        ingredients=domain_ings,
        constraints=constraints,
        substitution_rate=payload.substitution_rate,
    )

    ration_id = None
    if payload.save and result.is_optimal and result.evaluation:
        ration_id = _persist_ration(
            db,
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            group_id=group.id,
            name=payload.name,
            mode="optimization",
            solver_status=result.status,
            reqs_dict=reqs_dict,
            ev=result.evaluation,
            by_code=by_code,
            price_by_code=price_by_code,
        )

    return RationResponse(
        ration_id=ration_id,
        currency="DZD",
        solver_status=result.status,
        is_optimal=result.is_optimal,
        message=result.message,
        requirements=reqs_dict,
        evaluation=asdict(result.evaluation) if result.evaluation else None,
    )
