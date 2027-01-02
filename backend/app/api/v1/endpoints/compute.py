from __future__ import annotations

import math
from typing import Any, Dict, List, Literal, Optional, Tuple

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.deps import get_current_user
from app.db.models import User

router = APIRouter(prefix="/compute", tags=["Protected Nutrition Engine"])


class ProfilePayload(BaseModel):
    species: Literal["dairy_cattle", "beef_cattle", "sheep", "goat"] = "dairy_cattle"
    animalCategory: Optional[str] = None
    youngBullType: Optional[str] = None
    dairyBreed: Optional[str] = None
    headCount: int = Field(default=1, ge=1)
    liveWeightKg: float = Field(default=600.0, gt=0)
    bodyConditionScore: float = Field(default=2.5, ge=0.0, le=5.0)
    activityFactor: float = Field(default=1.10, ge=0.8, le=1.5)
    parityMultiparous: bool = True
    milkYieldL: float = Field(default=0.0, ge=0.0)
    milkPriceDzdL: Optional[float] = Field(default=90.0, ge=0.0)
    fatGL: float = Field(default=38.0, ge=0.0)
    proteinGL: float = Field(default=32.0, ge=0.0)
    lactationStage: Literal["early", "mid", "late", "dry", "none"] = "mid"
    targetAdgG: float = Field(default=0.0, ge=0.0)
    climateMode: Literal["normal", "heat_moderate", "heat_severe"] = "normal"
    useInraInteractions: bool = True


class IngredientPayload(BaseModel):
    code: str
    name: str
    category: Literal["forage", "concentrate", "byproduct", "mineral_cmv", "urea_additive"]
    dmPct: float = Field(..., gt=0, le=100)
    ufl: float = 0.0
    ufv: float = 0.0
    pdinG: float = 0.0
    pdieG: float = 0.0
    uel: float = 0.0
    ueb: float = 0.0
    uem: float = 0.0
    crudeFiberPct: float = 0.0
    ndfPct: float = 0.0
    adfPct: float = 0.0
    starchPct: float = 0.0
    fednaEnlMcal: float = 0.0
    fednaEmMcal: float = 0.0
    fednaPbG: float = 0.0
    fednaPdiaG: float = 0.0
    caG: float = 0.0
    pG: float = 0.0
    eePct: Optional[float] = 0.0
    sugarsPct: Optional[float] = 0.0
    naG: Optional[float] = 0.0
    kG: Optional[float] = 0.0
    clG: Optional[float] = 0.0
    sG: Optional[float] = 0.0
    bprG: Optional[float] = None
    lysDiPctPdie: Optional[float] = None
    metDiPctPdie: Optional[float] = None
    priceDzdKg: float = 0.0
    defaultMaxAsFedKg: Optional[float] = None


class ConstraintPayload(BaseModel):
    enabled: bool = True
    minValue: str = ""
    maxValue: str = ""
    unit: Literal["kg_as_fed", "kg_dm", "pct_dm"] = "kg_as_fed"


class ComputeEvaluateIn(BaseModel):
    profile: ProfilePayload
    standard: Literal["INRA", "FEDNA"] = "INRA"
    ingredients: List[IngredientPayload]
    quantities: Dict[str, float] = Field(default_factory=dict)


class ComputeOptimizeIn(ComputeEvaluateIn):
    constraints: Dict[str, ConstraintPayload] = Field(default_factory=dict)


def _r(v: float, d: int = 2) -> float:
    return round(v, d)


def _climate_modifiers(p: ProfilePayload) -> Dict[str, Any]:
    if p.climateMode == "heat_severe":
        return {"intake": 0.85, "maint": 1.16, "baca_target": 360, "baca_min": 300, "baca_max": 440}
    if p.climateMode == "heat_moderate":
        return {"intake": 0.92, "maint": 1.08, "baca_target": 320, "baca_min": 260, "baca_max": 400}
    return {"intake": 1.0, "maint": 1.0, "baca_target": 250, "baca_min": 200, "baca_max": 350}


def _calc_requirements(p: ProfilePayload, standard: Literal["INRA", "FEDNA"]) -> Dict[str, Any]:
    lw = p.liveWeightKg
    mw = lw ** 0.75
    nec = min(5.0, max(0.0, p.bodyConditionScore))
    clim = _climate_modifiers(p)
    max_ee = 6.0 if p.species == "beef_cattle" else 5.5
    min_forage_ndf = 19.0 if p.species == "dairy_cattle" else (16.0 if p.species == "goat" else (12.0 if p.species == "sheep" else 10.0))

    if standard == "FEDNA":
        if p.species == "dairy_cattle":
            enl_maint = 0.08 * mw * p.activityFactor * clim["maint"]
            milk = 0.0 if p.lactationStage == "dry" else max(0.0, p.milkYieldL)
            enl_per_l = 0.3512 + 0.0962 * (p.fatGL / 10.0)
            enl_prod = 2.7 if p.lactationStage == "dry" else milk * enl_per_l
            bcs_delta_ufl = (
                -min(3.5, (nec - 2.0) * 1.8)
                if (p.lactationStage == "early" and nec > 2.25)
                else ((2.5 - nec) * 1.5 if (p.lactationStage in ("late", "dry") and nec < 2.5) else 0.0)
            )
            bcs_delta_enl = bcs_delta_ufl * 1.7
            pb = 1350.0 if p.lactationStage == "dry" else 5.6 * mw + milk * (1.8 + 0.025 * p.proteinGL) * 32.0
            pdia = 420.0 if p.lactationStage == "dry" else 1.5 * mw + milk * 18.0
            stage_factor = 0.85 if p.lactationStage == "early" else (1.02 if p.lactationStage == "late" else 1.0)
            parity_factor = 1.0 if p.parityMultiparous else 0.92
            fcm4 = milk * (0.4 + 0.015 * p.fatGL)
            max_dm = (
                0.02 * lw * (1.0 if p.parityMultiparous else 0.95)
                if p.lactationStage == "dry"
                else (0.372 * fcm4 + 0.0968 * mw) * stage_factor * parity_factor
            ) * clim["intake"]
            ca = 0.06 * lw + (20.0 if p.lactationStage == "dry" else milk * 3.5)
            ph = 0.045 * lw + (10.0 if p.lactationStage == "dry" else milk * 1.8)
            return {
                "standard": "FEDNA", "energyUnit": "ENl (Mcal)", "energyNeed": _r(max(4.0, enl_maint + enl_prod + bcs_delta_enl), 2),
                "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(pb, 0),
                "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(pdia, 0),
                "caNeedG": _r(ca, 1), "pNeedG": _r(ph, 1),
                "intakeUnit": "kg MS", "maxIntake": _r(max_dm, 1),
                "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 28.0, "minAdfPctDm": 18.0,
                "maxStarchPctDm": 26.0, "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.2,
                "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
                "bcsEnergyDelta": _r(bcs_delta_enl, 2), "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
            }
        if p.species == "beef_cattle":
            adg = max(0.0, p.targetAdgG) / 1000.0
            cat = p.animalCategory or "young_bull"
            yb_dmi = {"beef_ref": 0.0245, "beef_limited": 0.0230, "beef_high": 0.0255, "dairy": 0.0280, "dairy_cross": 0.0260}
            cat_dmi = {"young_bull": yb_dmi.get(p.youngBullType or "dairy_cross", 0.026), "bull": 0.022, "steer": 0.025, "cull_cow": 0.024}
            dmi_pct = cat_dmi.get(cat, 0.026)
            return {
                "standard": "FEDNA", "energyUnit": "EM (Mcal)", "energyNeed": _r(0.125 * mw * p.activityFactor * clim["maint"] + 5.8 * adg, 2),
                "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(4.8 * mw + 460.0 * adg, 0),
                "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(1.8 * mw + 160.0 * adg, 0),
                "caNeedG": _r(0.06 * lw + 18.0 * adg, 1), "pNeedG": _r(0.045 * lw + 10.0 * adg, 1),
                "intakeUnit": "kg MS", "maxIntake": _r(dmi_pct * lw * clim["intake"], 1),
                "minForagePctDm": 20.0, "minCbPctDm": 10.0, "minNdfPctDm": 22.0, "minAdfPctDm": 14.0,
                "maxStarchPctDm": 38.0, "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.2,
                "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
                "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
            }
        # Ovin / caprin FEDNA
        milk = max(0.0, p.milkYieldL)
        adg = max(0.0, p.targetAdgG) / 1000.0 if p.species == "sheep" else 0.0
        sheep_dmi = {"lamb": 0.032, "ram": 0.022, "cull_ewe": 0.026}.get(p.animalCategory or "lamb", 0.032)
        dmi_f = 0.03 if p.species == "goat" else sheep_dmi
        return {
            "standard": "FEDNA", "energyUnit": "ENl (Mcal)",
            "energyNeed": _r(0.06 * mw * p.activityFactor * clim["maint"] + milk * 0.72 + adg * 2.5, 2),
            "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(4.5 * mw + milk * 85.0 + adg * 380.0, 0),
            "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(1.5 * mw + milk * 28.0 + adg * 120.0, 0),
            "caNeedG": _r(0.08 * lw + milk * 3.8 + adg * 8.0, 1), "pNeedG": _r(0.055 * lw + milk * 2.1 + adg * 4.5, 1),
            "intakeUnit": "kg MS", "maxIntake": _r((dmi_f * lw + 0.35 * milk) * clim["intake"], 1),
            "minForagePctDm": 30.0 if p.species == "sheep" else 40.0, "minCbPctDm": 12.0 if p.species == "sheep" else 14.0,
            "minNdfPctDm": 25.0 if p.species == "sheep" else 28.0, "minAdfPctDm": 16.0 if p.species == "sheep" else 18.0,
            "maxStarchPctDm": 30.0 if p.species == "sheep" else 25.0,
            "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.2,
            "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
            "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
        }

    # INRA 2018
    if p.species == "dairy_cattle":
        iact = 0.95 if p.activityFactor <= 1.0 else (1.0 if p.activityFactor <= 1.1 else 1.1)
        ufl_maint = 0.0536 * mw * iact * clim["maint"]
        pdi_maint = 3.25 * mw
        ca_maint = 0.06 * lw
        p_maint = 0.045 * lw
        bcs_delta_ufl = (
            -min(3.5, (nec - 2.0) * 1.8)
            if (p.lactationStage == "early" and nec > 2.25)
            else ((2.5 - nec) * 1.5 if (p.lactationStage in ("late", "dry") and nec < 2.5) else 0.0)
        )
        if p.lactationStage == "dry":
            ci = max(5.0, (14.25 + 0.015 * (lw - 600.0) + (2.5 - nec)) * 0.88 * (1.0 if p.parityMultiparous else 0.95)) * clim["intake"]
            return {
                "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(max(4.0, ufl_maint + 1.6 + bcs_delta_ufl), 2),
                "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi_maint + 180.0, 1),
                "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi_maint + 180.0, 1),
                "caNeedG": _r(ca_maint + 20.0, 1), "pNeedG": _r(p_maint + 10.0, 1),
                "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
                "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 30.0, "minAdfPctDm": 18.0,
                "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
                "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
                "bcsEnergyDelta": _r(bcs_delta_ufl, 2), "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
            }
        milk = p.milkYieldL
        ufl_per_l = 0.42 + 0.0053 * (p.fatGL - 40.0) + 0.0032 * (p.proteinGL - 31.0)
        pdi_prod = milk * (1.56 * p.proteinGL)
        stage_f = 0.85 if p.lactationStage == "early" else 1.0
        parity_f = 1.0 if p.parityMultiparous else 0.9
        ci = max(5.0, (14.25 + 0.015 * (lw - 600.0) + 0.11 * milk + (2.5 - nec)) * stage_f * parity_f) * clim["intake"]
        return {
            "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(max(4.0, ufl_maint + milk * ufl_per_l + bcs_delta_ufl), 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi_maint + pdi_prod, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi_maint + pdi_prod, 1),
            "caNeedG": _r(ca_maint + milk * 3.5, 1), "pNeedG": _r(p_maint + milk * 1.8, 1),
            "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
            "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 30.0, "minAdfPctDm": 18.0,
            "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
            "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
            "bcsEnergyDelta": _r(bcs_delta_ufl, 2), "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
        }

    if p.species == "beef_cattle":
        adg = p.targetAdgG / 1000.0
        cat = p.animalCategory or "young_bull"
        yb = {"beef_ref": (0.284, 0.54), "beef_limited": (0.220, 0.57), "beef_high": (0.233, 0.575), "dairy": (0.157, 0.652), "dairy_cross": (0.200, 0.60)}
        if cat == "young_bull":
            k, e = yb.get(p.youngBullType or "dairy_cross", (0.200, 0.60))
            ci = k * (lw ** e)
        elif cat == "steer":
            ci = 0.2205 * (lw ** 0.60)
        elif cat == "cull_cow":
            ci = max(4.0, 3.2 + 0.015 * lw - 0.002 * lw * (nec - 2.5))
        else:
            ci = 0.082 * mw
        ufv = (1.4 + 0.6 * (lw / 100.0)) * p.activityFactor * 0.93 * clim["maint"] + (2.1 * adg + 1.1 * (adg ** 2)) * ((lw / 400.0) ** 0.75)
        pdi = 3.25 * mw + 320.0 * adg
        return {
            "standard": "INRA", "energyUnit": "UFV", "energyNeed": _r(ufv, 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
            "caNeedG": _r(0.06 * lw + 18.0 * adg, 1), "pNeedG": _r(0.045 * lw + 10.0 * adg, 1),
            "intakeUnit": "UEB", "maxIntake": _r(ci * clim["intake"], 2),
            "minForagePctDm": 25.0, "minCbPctDm": 12.0, "minNdfPctDm": 24.0, "minAdfPctDm": 14.0,
            "maxStarchPctDm": 35.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
            "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
            "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
        }

    if p.species == "goat":
        milk = max(0.0, p.milkYieldL)
        ufl = max(0.2, 0.79 + 0.01 * (lw - 60.0)) * p.activityFactor * clim["maint"] + milk * (0.40 + 0.0055 * (p.fatGL - 35.0) + 0.0033 * (p.proteinGL - 31.0))
        pdi = max(15.0, 50.0 + 0.62 * (lw - 60.0)) + 45.0 * milk
        ci = max(0.5, 1.30 + 0.016 * (lw - 60.0) + 0.24 * milk) * clim["intake"]
        return {
            "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl, 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
            "caNeedG": _r(0.08 * lw + milk * 3.8, 1), "pNeedG": _r(0.055 * lw + milk * 2.1, 1),
            "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
            "minForagePctDm": 40.0, "minCbPctDm": 14.0, "minNdfPctDm": 28.0, "minAdfPctDm": 17.0,
            "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
            "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
            "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
        }

    # Sheep INRA 2018
    sheep_cat = p.animalCategory or "lamb"
    adg_g = max(0.0, p.targetAdgG)
    if sheep_cat == "lamb":
        return {
            "standard": "INRA", "energyUnit": "UFV", "energyNeed": _r(0.018 * lw * clim["maint"] + 0.20 * (adg_g / 100.0), 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(1.56 * lw + 26.7 * (adg_g / 100.0), 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(1.56 * lw + 26.7 * (adg_g / 100.0), 1),
            "caNeedG": _r(0.08 * lw + 8.0 * (adg_g / 1000.0), 1), "pNeedG": _r(0.055 * lw + 4.5 * (adg_g / 1000.0), 1),
            "intakeUnit": "UEM", "maxIntake": _r(0.075 * mw * clim["intake"], 2),
            "minForagePctDm": 20.0, "minCbPctDm": 10.0, "minNdfPctDm": 22.0, "minAdfPctDm": 14.0,
            "maxStarchPctDm": 38.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
            "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
            "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
        }
    ram_mult = 1.10 if sheep_cat == "ram" else 1.0
    milk = max(0.0, p.milkYieldL)
    adg = adg_g / 1000.0
    ufl = 0.0345 * mw * p.activityFactor * ram_mult * clim["maint"] + milk * (0.44 * (0.4 + 0.015 * p.fatGL)) + adg * 2.2
    pdi = 2.5 * mw * ram_mult + milk * (1.56 * p.proteinGL) + adg * 310.0
    return {
        "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl, 2),
        "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
        "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
        "caNeedG": _r(0.08 * lw + milk * 3.8 + adg * 8.0, 1), "pNeedG": _r(0.055 * lw + milk * 2.1 + adg * 4.5, 1),
        "intakeUnit": "UEM", "maxIntake": _r((0.081 * mw + 0.35 * milk) * clim["intake"], 2),
        "minForagePctDm": 30.0, "minCbPctDm": 12.0, "minNdfPctDm": 25.0, "minAdfPctDm": 16.0,
        "maxStarchPctDm": 30.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
        "maxEePctDm": max_ee, "minForageNdfPctDm": min_forage_ndf,
        "climateIntakeFactor": clim["intake"], "climateMaintFactor": clim["maint"],
    }


def _intake_coeff_as_fed(ing: IngredientPayload, reqs: Dict[str, Any]) -> float:
    dm_f = ing.dmPct / 100.0
    if reqs["standard"] == "FEDNA":
        return dm_f
    if ing.category == "forage":
        unit = reqs["intakeUnit"]
        ue = ing.uel if unit == "UEL" else (ing.ueb if unit == "UEB" else ing.uem)
        return dm_f * ue
    if ing.category in ("concentrate", "byproduct"):
        return dm_f * 0.45
    return 0.0


def _evaluate(
    p: ProfilePayload,
    reqs: Dict[str, Any],
    ings: List[IngredientPayload],
    qty_map: Dict[str, float],
) -> Dict[str, Any]:
    total_as_fed = total_dm = energy = p1 = p2 = intake = forage_dm = conc_dm = forage_ndf_sum = 0.0
    cb_sum = ndf_sum = adf_sum = starch_sum = ca = ph = cost = ee_sum = bpr_sum = 0.0
    na_sum = k_sum = cl_sum = s_sum = lys_sum = met_sum = pdie_tot = 0.0
    lines: List[Dict[str, Any]] = []

    def _ext_ee(ing: IngredientPayload) -> float:
        if ing.eePct is not None:
            return float(ing.eePct)
        return 2.0 if ing.category == "forage" else (0.0 if ing.category in ("mineral_cmv", "urea_additive") else 2.5)

    def _ext_bpr(ing: IngredientPayload) -> float:
        if ing.bprG is not None:
            return float(ing.bprG)
        if ing.category == "mineral_cmv":
            return 0.0
        return round(ing.fednaPbG - ing.fednaPdiaG * 1.25 - max(0.0, ing.pdieG - ing.fednaPdiaG) * 1.56)

    for ing in ings:
        q = max(0.0, float(qty_map.get(ing.code, 0.0)))
        if q <= 0:
            continue
        dm = q * (ing.dmPct / 100.0)
        total_as_fed += q
        total_dm += dm
        if reqs["standard"] == "FEDNA":
            energy += dm * (ing.fednaEnlMcal if reqs["energyUnit"] == "ENl (Mcal)" else ing.fednaEmMcal)
            p1 += dm * ing.fednaPbG
            p2 += dm * ing.fednaPdiaG
        else:
            energy += dm * (ing.ufl if reqs["energyUnit"] == "UFL" else ing.ufv)
            p1 += dm * ing.pdinG
            p2 += dm * ing.pdieG
        intake += q * _intake_coeff_as_fed(ing, reqs)
        if ing.category == "forage":
            forage_dm += dm
            forage_ndf_sum += dm * ing.ndfPct
        elif ing.category in ("concentrate", "byproduct"):
            conc_dm += dm
        cb_sum += dm * ing.crudeFiberPct
        ndf_sum += dm * ing.ndfPct
        adf_sum += dm * ing.adfPct
        starch_sum += dm * ing.starchPct
        ca += dm * ing.caG
        ph += dm * ing.pG
        ee_sum += dm * _ext_ee(ing)
        bpr_sum += dm * _ext_bpr(ing)
        na_sum += dm * (ing.naG or 0.0)
        k_sum += dm * (ing.kG or 0.0)
        cl_sum += dm * (ing.clG or 0.0)
        s_sum += dm * (ing.sG or 0.0)
        pdie_feed = dm * ing.pdieG
        pdie_tot += pdie_feed
        if ing.code == "AD3010":
            met_sum += dm * 850.0
        elif ing.code == "AD4010":
            lys_sum += dm * 800.0
        else:
            lys_pct = float(ing.lysDiPctPdie) if ing.lysDiPctPdie is not None else (0.0 if ing.category in ("mineral_cmv", "urea_additive") else (6.9 if ing.category == "forage" else 6.5))
            met_pct = float(ing.metDiPctPdie) if ing.metDiPctPdie is not None else (0.0 if ing.category in ("mineral_cmv", "urea_additive") else 1.9)
            lys_sum += (pdie_feed * lys_pct) / 100.0
            met_sum += (pdie_feed * met_pct) / 100.0
        cost += q * ing.priceDzdKg

    for ing in ings:
        q = max(0.0, float(qty_map.get(ing.code, 0.0)))
        if q <= 0:
            continue
        dm = q * (ing.dmPct / 100.0)
        lines.append({
            "code": ing.code, "name": ing.name,
            "qtyAsFedKg": _r(q, 2), "qtyDmKg": _r(dm, 2),
            "pctDm": _r((dm / total_dm * 100.0) if total_dm > 0 else 0.0, 1),
            "costPerHeadDay": _r(q * ing.priceDzdKg, 2),
            "batchAsFedKg": _r(q * p.headCount, 2),
        })

    forage_pct = (forage_dm / total_dm * 100.0) if total_dm > 0 else 0.0
    forage_ndf_pct = (forage_ndf_sum / total_dm) if total_dm > 0 else 0.0
    cb_pct = (cb_sum / total_dm) if total_dm > 0 else 0.0
    ndf_pct = (ndf_sum / total_dm) if total_dm > 0 else 0.0
    adf_pct = (adf_sum / total_dm) if total_dm > 0 else 0.0
    starch_pct = (starch_sum / total_dm) if total_dm > 0 else 0.0
    ee_pct = (ee_sum / total_dm) if total_dm > 0 else 0.0
    bpr_kg_dm = (bpr_sum / total_dm) if total_dm > 0 else 0.0
    ca_p = (ca / ph) if ph > 0 else None

    energy_raw = energy
    delta_dmo_pct = 0.0
    if reqs["standard"] == "INRA" and p.useInraInteractions and total_dm > 0:
        ni_pct = (total_dm / max(20.0, p.liveWeightKg)) * 100.0
        pco = conc_dm / total_dm
        delta_ni = -2.74 * (ni_pct - 2.0)
        small_f = 0.5 if p.species in ("sheep", "goat") else 1.0
        delta_co = (-6.5 / (1.0 + (0.35 / pco) ** 3)) * small_f if pco > 0.01 else 0.0
        delta_bpr = max(-3.0, 0.06 * bpr_kg_dm) if bpr_kg_dm < 0 else min(2.0, 0.042 * bpr_kg_dm)
        delta_dmo_pct = delta_ni + delta_co + delta_bpr
        k_int = max(0.92, min(1.03, 1.0 + (delta_dmo_pct / 72.0) * 0.5))
        energy = energy_raw * k_int

    pdi_gap = ((p1 - p2) / energy) if (reqs["standard"] == "INRA" and energy > 0) else None
    lys_pct_pdie = (lys_sum / pdie_tot * 100.0) if pdie_tot > 0 else 0.0
    met_pct_pdie = (met_sum / pdie_tot * 100.0) if pdie_tot > 0 else 0.0
    dcad = (
        ((na_sum / total_dm) * 43.5 + (k_sum / total_dm) * 25.6)
        - ((cl_sum / total_dm) * 28.2 + (s_sum / total_dm) * 62.4)
    ) if total_dm > 0 else 0.0

    alerts: List[Dict[str, str]] = []
    intake_pct = (intake / reqs["maxIntake"] * 100.0) if reqs["maxIntake"] > 0 else 0.0
    if intake_pct > 100.1:
        alerts.append({"level": "critical", "code": "CI_EXCEEDED", "message": f"Capacité d'ingestion dépassée ({intake:.2f} > {reqs['maxIntake']:.2f} {reqs['intakeUnit']})."})
    if total_dm > 0 and starch_pct > reqs["maxStarchPctDm"]:
        alerts.append({"level": "critical", "code": "ACIDOSIS_STARCH", "message": f"Risque d'acidose : amidon élevé ({starch_pct:.1f}% MS > {reqs['maxStarchPctDm']}%)."})
    if reqs["standard"] == "INRA" and total_dm > 0 and cb_pct < reqs["minCbPctDm"]:
        alerts.append({"level": "critical", "code": "LOW_CB_FIBER", "message": f"Déficit en cellulose brute ({cb_pct:.1f}% MS < {reqs['minCbPctDm']}%)."})
    if reqs["standard"] == "FEDNA" and total_dm > 0 and adf_pct < reqs["minAdfPctDm"]:
        alerts.append({"level": "critical", "code": "LOW_ADF", "message": f"ADF bas selon FEDNA ({adf_pct:.1f}% MS < {reqs['minAdfPctDm']}%)."})
    if total_dm > 0 and ndf_pct < reqs["minNdfPctDm"]:
        alerts.append({"level": "warning", "code": "LOW_NDF", "message": f"NDF bas ({ndf_pct:.1f}% MS < {reqs['minNdfPctDm']}%)."})
    if pdi_gap is not None and abs(pdi_gap) > reqs["maxPdiGapGPerUf"]:
        alerts.append({"level": "warning", "code": "PDI_IMBALANCE", "message": f"Déséquilibre PDIN/PDIE ({pdi_gap:+.1f} g/{reqs['energyUnit']})."})
    ca_p_disp = _r(ca_p, 2) if ca_p is not None else None
    if ca_p_disp is not None and (ca_p_disp < reqs["caPMin"] or ca_p_disp > reqs["caPMax"]):
        alerts.append({"level": "warning", "code": "CA_P_RATIO", "message": f"Rapport Ca/P hors cible ({ca_p_disp:.2f}, idéal {reqs['caPMin']}–{reqs['caPMax']})."})
    min_fndf = reqs.get("minForageNdfPctDm", 19.0)
    if total_dm > 0 and forage_ndf_pct < min_fndf:
        alerts.append({"level": "warning", "code": "LOW_FORAGE_NDF", "message": f"NDF fourrager bas ({forage_ndf_pct:.1f}% MS < {min_fndf}%)."})
    max_ee_val = reqs.get("maxEePctDm", 5.5)
    if total_dm > 0 and ee_pct > max_ee_val:
        alerts.append({"level": "critical" if ee_pct > max_ee_val + 1.0 else "warning", "code": "HIGH_FAT_EE", "message": f"Matière grasse élevée ({ee_pct:.1f}% MS > {max_ee_val}%)."})

    return {
        "totalAsFedKg": _r(total_as_fed, 2), "totalDmKg": _r(total_dm, 2),
        "energySupply": _r(energy, 2), "energyRawSupply": _r(energy_raw, 2),
        "proteinPrimarySupplyG": _r(p1, 1), "proteinSecondarySupplyG": _r(p2, 1),
        "intakeEffective": _r(intake, 2), "foragePctDm": _r(forage_pct, 1),
        "forageNdfPctDm": _r(forage_ndf_pct, 1),
        "cbPctDm": _r(cb_pct, 1), "ndfPctDm": _r(ndf_pct, 1), "adfPctDm": _r(adf_pct, 1),
        "starchPctDm": _r(starch_pct, 1), "eePctDm": _r(ee_pct, 1),
        "bprGPerKgDm": _r(bpr_kg_dm, 0), "deltaDmoTotalPct": _r(delta_dmo_pct, 1),
        "lysDiPctPdie": _r(lys_pct_pdie, 2), "metDiPctPdie": _r(met_pct_pdie, 2),
        "lysDiSupplyG": _r(lys_sum, 1), "metDiSupplyG": _r(met_sum, 1),
        "caSupplyG": _r(ca, 1), "pSupplyG": _r(ph, 1),
        "caPRatio": _r(ca_p, 2) if ca_p is not None else None,
        "pdiGapGPerUf": _r(pdi_gap, 1) if pdi_gap is not None else None,
        "dcadMeqKgDm": _r(dcad, 0), "costPerHeadDay": _r(cost, 2),
        "costPerBatchDay": _r(cost * p.headCount, 2),
        "costPerLiterMilk": _r(cost / p.milkYieldL, 2) if p.milkYieldL > 0 else None,
        "lines": lines, "alerts": alerts,
    }


def _optimize(
    p: ProfilePayload,
    reqs: Dict[str, Any],
    ings: List[IngredientPayload],
    current_qty: Dict[str, float],
    constraints: Dict[str, ConstraintPayload],
) -> Tuple[Dict[str, float], str, Optional[str]]:
    active = [i for i in ings if (constraints.get(i.code).enabled if i.code in constraints else True)]
    active_codes = {i.code for i in active}

    def bounds(ing: IngredientPayload):
        c = constraints.get(ing.code)
        lo = 0.0
        hi = ing.defaultMaxAsFedKg if (ing.defaultMaxAsFedKg and ing.defaultMaxAsFedKg > 0) else (
            40.0 if ing.category == "forage" else (0.5 if ing.category == "mineral_cmv" else 10.0)
        )
        if c and c.unit == "kg_as_fed":
            if c.minValue != "":
                try:
                    lo = max(lo, float(c.minValue))
                except ValueError:
                    pass
            if c.maxValue != "":
                try:
                    hi = min(hi, float(c.maxValue))
                except ValueError:
                    pass
        elif c and c.unit == "kg_dm":
            dmf = ing.dmPct / 100.0
            if c.minValue != "":
                try:
                    lo = max(lo, float(c.minValue) / dmf)
                except ValueError:
                    pass
            if c.maxValue != "":
                try:
                    hi = min(hi, float(c.maxValue) / dmf)
                except ValueError:
                    pass
        return lo, max(lo, hi)

    def clamp(ing: IngredientPayload, val: float) -> float:
        lo, hi = bounds(ing)
        return min(hi, max(lo, val))

    def total_intake(q: Dict[str, float]) -> float:
        return sum(max(0.0, q.get(i.code, 0.0)) * _intake_coeff_as_fed(i, reqs) for i in active)

    def reduce_cap(q: Dict[str, float], allow_below_min: bool) -> None:
        bulky = sorted([i for i in active if _intake_coeff_as_fed(i, reqs) > 0], key=lambda x: _intake_coeff_as_fed(x, reqs), reverse=True)
        for _ in range(1200):
            tot = total_intake(q)
            if tot <= reqs["maxIntake"] - 1e-4:
                break
            excess = tot - reqs["maxIntake"]
            changed = False
            for ing in bulky:
                min_a = 0.0 if allow_below_min else bounds(ing)[0]
                avail = q.get(ing.code, 0.0) - min_a
                if avail <= 1e-4:
                    continue
                drop = min(avail, max(0.01, excess / _intake_coeff_as_fed(ing, reqs)))
                q[ing.code] = max(min_a, q.get(ing.code, 0.0) - drop)
                changed = True
                break
            if not changed:
                break

    def _diag_from_ev(ev_chk: Dict[str, Any]) -> Optional[str]:
        gaps: List[str] = []
        if ev_chk["intakeEffective"] > reqs["maxIntake"] + 0.05:
            gaps.append(f"CI dépassée ({ev_chk['intakeEffective']}/{reqs['maxIntake']})")
        if ev_chk["energySupply"] < reqs["energyNeed"] - 0.15:
            gaps.append(f"Énergie ({ev_chk['energySupply']}/{reqs['energyNeed']} {reqs['energyUnit']})")
        if ev_chk["proteinPrimarySupplyG"] < reqs["proteinPrimaryNeedG"] - 25:
            gaps.append(f"{reqs['proteinPrimaryLabel']} ({ev_chk['proteinPrimarySupplyG']}/{reqs['proteinPrimaryNeedG']} g)")
        if ev_chk["proteinSecondarySupplyG"] < reqs["proteinSecondaryNeedG"] - 25:
            gaps.append(f"{reqs['proteinSecondaryLabel']} ({ev_chk['proteinSecondarySupplyG']}/{reqs['proteinSecondaryNeedG']} g)")
        if ev_chk["foragePctDm"] < reqs["minForagePctDm"] - 1.0:
            gaps.append(f"Fourrages ({ev_chk['foragePctDm']}% < {reqs['minForagePctDm']}%)")
        if ev_chk["starchPctDm"] > reqs["maxStarchPctDm"] + 0.5:
            gaps.append(f"Amidon ({ev_chk['starchPctDm']}% > {reqs['maxStarchPctDm']}%)")
        if ev_chk["eePctDm"] > reqs.get("maxEePctDm", 5.5) + 0.3:
            gaps.append(f"MG/EE ({ev_chk['eePctDm']}% > {reqs.get('maxEePctDm', 5.5)}%)")
        if not gaps:
            return None
        return "Bornes Min/Max trop serrées pour couvrir : " + ", ".join(gaps) + "."

    def _run_simplex_pulp() -> Optional[Tuple[Dict[str, float], str, Optional[str]]]:
        try:
            import inspect
            import pulp  # type: ignore
        except ImportError:
            return None
        if not active:
            return None

        try:
            _lp_params = set(inspect.signature(pulp.LpVariable.__init__).parameters.keys())
        except Exception:
            _lp_params = set()

        def _make_var(prob_obj: Any, vname: str, lo: float = 0.0, hi: Optional[float] = None):
            if hasattr(prob_obj, "add_variable"):
                kw: Dict[str, Any] = {"lowBound": lo, "cat": "Continuous"}
                if hi is not None:
                    kw["upBound"] = hi
                try:
                    return prob_obj.add_variable(vname, **kw)
                except TypeError:
                    return prob_obj.add_variable(vname, lo, hi, "Continuous")
            if "lowBound" in _lp_params:
                return pulp.LpVariable(vname, lowBound=lo, upBound=hi, cat="Continuous")
            if "low_bound" in _lp_params:
                return pulp.LpVariable(vname, low_bound=lo, up_bound=hi, cat="Continuous")
            if "lowbound" in _lp_params:
                return pulp.LpVariable(vname, lowbound=lo, upbound=hi, cat="Continuous")
            return pulp.LpVariable(vname, lo, hi, "Continuous")

        def _ing_ee(ing: IngredientPayload) -> float:
            if ing.eePct is not None:
                return float(ing.eePct)
            return 2.0 if ing.category == "forage" else (0.0 if ing.category in ("mineral_cmv", "urea_additive") else 2.5)

        def _ing_bpr(ing: IngredientPayload) -> float:
            if ing.bprG is not None:
                return float(ing.bprG)
            if ing.category == "mineral_cmv":
                return 0.0
            return round(ing.fednaPbG - ing.fednaPdiaG * 1.25 - max(0.0, ing.pdieG - ing.fednaPdiaG) * 1.56)

        def _linearized_energy(q_ref: Optional[Dict[str, float]]) -> Tuple[Dict[str, float], float]:
            u_eff: Dict[str, float] = {}
            for ing in active:
                u_eff[ing.code] = (
                    (ing.fednaEnlMcal if reqs["energyUnit"] == "ENl (Mcal)" else ing.fednaEmMcal)
                    if reqs["standard"] == "FEDNA"
                    else (ing.ufl if reqs["energyUnit"] == "UFL" else ing.ufv)
                )
            if q_ref is None or reqs["standard"] != "INRA" or not p.useInraInteractions:
                return u_eff, 0.0

            d0 = c0 = b0 = e0 = 0.0
            for ing in active:
                q_val = max(0.0, float(q_ref.get(ing.code, 0.0)))
                if q_val <= 0:
                    continue
                dm = q_val * (ing.dmPct / 100.0)
                d0 += dm
                if ing.category in ("concentrate", "byproduct"):
                    c0 += dm
                b0 += dm * _ing_bpr(ing)
                e0 += dm * u_eff[ing.code]
            if d0 <= 1e-4 or e0 <= 1e-4:
                return u_eff, 0.0

            lw_safe = max(20.0, p.liveWeightKg)
            ni0 = (d0 / lw_safe) * 100.0
            pco0 = c0 / d0
            bpr0 = b0 / d0
            small_f = 0.5 if p.species in ("sheep", "goat") else 1.0
            delta_ni = -2.74 * (ni0 - 2.0)
            delta_co = (-6.5 / (1.0 + (0.35 / pco0) ** 3)) * small_f if pco0 > 0.01 else 0.0
            delta_bpr = max(-3.0, 0.06 * bpr0) if bpr0 < 0 else min(2.0, 0.042 * bpr0)
            k_raw = 1.0 + ((delta_ni + delta_co + delta_bpr) / 72.0) * 0.5
            k0 = max(0.92, min(1.03, k_raw))

            if 0.92 < k_raw < 1.03:
                dk_dni = (0.5 / 72.0) * (-2.74)
                if pco0 > 0.01:
                    r3 = (0.35 / pco0) ** 3
                    dk_dpco = (0.5 / 72.0) * small_f * (-6.5 * 3.0 * r3 / (pco0 * ((1.0 + r3) ** 2)))
                else:
                    dk_dpco = 0.0
                if -50.0 < bpr0 < 0.0:
                    dk_dbpr = (0.5 / 72.0) * 0.06
                elif 0.0 <= bpr0 < 47.6:
                    dk_dbpr = (0.5 / 72.0) * 0.042
                else:
                    dk_dbpr = 0.0
            else:
                dk_dni = dk_dpco = dk_dbpr = 0.0

            out_u: Dict[str, float] = {}
            for ing in active:
                is_conc = 1.0 if ing.category in ("concentrate", "byproduct") else 0.0
                bpr_i = _ing_bpr(ing)
                dk_ddm_i = (
                    dk_dni * (100.0 / lw_safe)
                    + dk_dpco * ((is_conc - pco0) / d0)
                    + dk_dbpr * ((bpr_i - bpr0) / d0)
                )
                out_u[ing.code] = k0 * u_eff[ing.code] + e0 * dk_ddm_i
            c_const = -e0 * dk_dni * ni0
            return out_u, c_const

        def _solve_lp(u_eff: Dict[str, float], c_const: float) -> Optional[Dict[str, float]]:
            prob = pulp.LpProblem("NutriRum_LP", pulp.LpMinimize)
            x: Dict[str, Any] = {}
            for idx, ing in enumerate(active):
                lo, hi = bounds(ing)
                x[ing.code] = _make_var(prob, f"x_{idx}", lo=lo, hi=hi)

            s_ci = _make_var(prob, "s_ci", lo=0.0)
            s_en = _make_var(prob, "s_en", lo=0.0)
            s_p1 = _make_var(prob, "s_p1", lo=0.0)
            s_p2 = _make_var(prob, "s_p2", lo=0.0)
            s_pdi_pos = _make_var(prob, "s_pdi_pos", lo=0.0)
            s_pdi_neg = _make_var(prob, "s_pdi_neg", lo=0.0)
            s_for = _make_var(prob, "s_for", lo=0.0)
            s_fndf = _make_var(prob, "s_fndf", lo=0.0)
            s_cb = _make_var(prob, "s_cb", lo=0.0)
            s_adf = _make_var(prob, "s_adf", lo=0.0)
            s_ndf = _make_var(prob, "s_ndf", lo=0.0)
            s_starch = _make_var(prob, "s_starch", lo=0.0)
            s_ee = _make_var(prob, "s_ee", lo=0.0)
            s_ca = _make_var(prob, "s_ca", lo=0.0)
            s_ph = _make_var(prob, "s_ph", lo=0.0)
            s_cap_lo = _make_var(prob, "s_cap_lo", lo=0.0)
            s_cap_hi = _make_var(prob, "s_cap_hi", lo=0.0)

            dm_terms = [(ing.dmPct / 100.0) * x[ing.code] for ing in active]
            dm_tot = pulp.lpSum(dm_terms)

            en_expr = pulp.lpSum(
                (ing.dmPct / 100.0) * u_eff[ing.code] * x[ing.code]
                for ing in active
            )
            p1_expr = pulp.lpSum(
                (ing.dmPct / 100.0) * (ing.fednaPbG if reqs["standard"] == "FEDNA" else ing.pdinG) * x[ing.code]
                for ing in active
            )
            p2_expr = pulp.lpSum(
                (ing.dmPct / 100.0) * (ing.fednaPdiaG if reqs["standard"] == "FEDNA" else ing.pdieG) * x[ing.code]
                for ing in active
            )
            in_expr = pulp.lpSum(_intake_coeff_as_fed(ing, reqs) * x[ing.code] for ing in active)
            for_dm_expr = pulp.lpSum((ing.dmPct / 100.0) * x[ing.code] for ing in active if ing.category == "forage")
            fndf_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.ndfPct * x[ing.code] for ing in active if ing.category == "forage")
            cb_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.crudeFiberPct * x[ing.code] for ing in active)
            ndf_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.ndfPct * x[ing.code] for ing in active)
            adf_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.adfPct * x[ing.code] for ing in active)
            starch_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.starchPct * x[ing.code] for ing in active)
            ee_expr = pulp.lpSum((ing.dmPct / 100.0) * _ing_ee(ing) * x[ing.code] for ing in active)
            ca_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.caG * x[ing.code] for ing in active)
            ph_expr = pulp.lpSum((ing.dmPct / 100.0) * ing.pG * x[ing.code] for ing in active)
            cost_expr = pulp.lpSum(ing.priceDzdKg * x[ing.code] for ing in active)

            # Objectif exact : moindre coût + variables d'écart fortement pénalisées (CI dur en priorité absolue)
            prob += (
                cost_expr
                + 10_000_000 * s_ci
                + 80_000 * s_en
                + 50 * s_p1
                + 50 * s_p2
                + 10 * s_pdi_pos
                + 10 * s_pdi_neg
                + 4000 * s_for
                + 350 * s_fndf
                + 350 * s_cb
                + 350 * s_adf
                + 150 * s_ndf
                + 400 * s_starch
                + 400 * s_ee
                + 250 * s_ca
                + 250 * s_ph
                + 300 * s_cap_lo
                + 300 * s_cap_hi
            )

            # Contraintes linéaires exactes (style BRILL + linéarisation Taylor INRA 2018)
            prob += in_expr - s_ci <= reqs["maxIntake"] * 0.9985
            prob += en_expr + c_const + s_en >= reqs["energyNeed"]
            prob += p1_expr + s_p1 >= reqs["proteinPrimaryNeedG"]
            prob += p2_expr + s_p2 >= reqs["proteinSecondaryNeedG"]
            if reqs["standard"] == "INRA":
                max_gap = reqs["maxPdiGapGPerUf"] * max(1.0, reqs["energyNeed"])
                prob += p1_expr - p2_expr - s_pdi_pos <= max_gap
                prob += p2_expr - p1_expr - s_pdi_neg <= max_gap
                prob += cb_expr + s_cb >= reqs["minCbPctDm"] * dm_tot
            else:
                prob += adf_expr + s_adf >= reqs["minAdfPctDm"] * dm_tot
            prob += for_dm_expr + s_for >= (reqs["minForagePctDm"] / 100.0) * dm_tot
            prob += fndf_expr + s_fndf >= reqs.get("minForageNdfPctDm", 19.0) * dm_tot
            prob += ndf_expr + s_ndf >= reqs["minNdfPctDm"] * dm_tot
            prob += starch_expr - s_starch <= reqs["maxStarchPctDm"] * dm_tot
            prob += ee_expr - s_ee <= reqs.get("maxEePctDm", 5.5) * dm_tot
            prob += ca_expr + s_ca >= reqs["caNeedG"]
            prob += ph_expr + s_ph >= reqs["pNeedG"]
            prob += ca_expr + s_cap_lo >= (reqs["caPMin"] + 0.015) * ph_expr
            prob += ca_expr - s_cap_hi <= reqs["caPMax"] * ph_expr

            status = None
            solver_candidates = [
                lambda: pulp.COIN_CMD(path="/usr/bin/cbc", msg=False, timeLimit=5),
                lambda: pulp.PULP_CBC_CMD(msg=False, timeLimit=5),
                lambda: pulp.COIN_CMD(path="/usr/bin/cbc", msg=False),
                lambda: pulp.PULP_CBC_CMD(msg=False),
                lambda: None,
            ]
            for mk_solver in solver_candidates:
                try:
                    slv = mk_solver()
                    status = prob.solve(slv) if slv is not None else prob.solve()
                    break
                except Exception as exc:
                    print(f"[NutriRum LP] Solver fallback ({type(exc).__name__}): {exc}")
                    status = None

            if status is None:
                return None

            is_ok = False
            if isinstance(status, int):
                is_ok = pulp.LpStatus.get(status) in ("Optimal", "Feasible")
            else:
                st_str = str(getattr(status, "status", status)).lower()
                is_ok = ("optimal" in st_str) or ("feasible" in st_str) or (getattr(prob, "status", 0) == 1)
            if not is_ok:
                return None

            out = {i.code: 0.0 for i in ings}
            for ing in active:
                var = x[ing.code]
                val = var.value() if (hasattr(var, "value") and callable(var.value)) else pulp.value(var)
                out[ing.code] = max(0.0, float(val)) if val is not None else 0.0
            return out

        u1, c1 = _linearized_energy(None)
        q_curr = _solve_lp(u1, c1)
        if q_curr is None:
            return None

        best_q = q_curr
        if reqs["standard"] == "INRA" and p.useInraInteractions:
            best_score = float("inf")
            for _slp_iter in range(3):
                u_lin, c_lin = _linearized_energy(q_curr)
                q_next = _solve_lp(u_lin, c_lin)
                if q_next is None:
                    break
                ev_n = _evaluate(p, reqs, ings, q_next)
                # Pénalise tout déficit énergétique non linéaire résiduel pour choisir l'itéré le plus fiable
                en_def = max(0.0, reqs["energyNeed"] - ev_n["energySupply"])
                sc_n = ev_n["costPerHeadDay"] + en_def * 80_000.0
                if sc_n < best_score:
                    best_score = sc_n
                    best_q = q_next
                max_diff = max(abs(q_next.get(i.code, 0.0) - q_curr.get(i.code, 0.0)) for i in active)
                q_curr = q_next
                if max_diff < 0.02 and en_def <= 0.02:
                    break

        for k in list(best_q.keys()):
            best_q[k] = _r(best_q[k], 2)

        def _cur_in_lp() -> float:
            return _evaluate(p, reqs, ings, best_q)["intakeEffective"]

        if _cur_in_lp() > reqs["maxIntake"]:
            for allow_min in (False, True):
                bulky = sorted([i for i in active if _intake_coeff_as_fed(i, reqs) > 0], key=lambda x: _intake_coeff_as_fed(x, reqs), reverse=True)
                for _ in range(2000):
                    if _cur_in_lp() <= reqs["maxIntake"]:
                        break
                    trimmed = False
                    for ing in bulky:
                        min_a = 0.0 if allow_min else bounds(ing)[0]
                        if best_q[ing.code] - min_a >= 0.01:
                            best_q[ing.code] = _r(max(min_a, best_q[ing.code] - 0.01), 2)
                            trimmed = True
                            break
                    if not trimmed:
                        break
                if _cur_in_lp() <= reqs["maxIntake"]:
                    break

        ev_final = _evaluate(p, reqs, ings, best_q)
        return best_q, "simplex_cbc", _diag_from_ev(ev_final)

    try:
        lp_res = _run_simplex_pulp()
    except Exception as exc:
        print(f"[NutriRum LP] Exception inattendue ({type(exc).__name__}): {exc}")
        lp_res = None
    if lp_res is not None:
        return lp_res

    def objective(q: Dict[str, float]) -> float:
        ev = _evaluate(p, reqs, ings, q)
        pen = 0.0
        if ev["intakeEffective"] > reqs["maxIntake"]:
            ex = ev["intakeEffective"] - reqs["maxIntake"]
            pen += 10_000_000 + ex * 1_000_000 + (ex ** 2) * 1_000_000
        if ev["energySupply"] < reqs["energyNeed"]:
            pen += ((reqs["energyNeed"] - ev["energySupply"]) ** 2) * 8000
        if ev["proteinPrimarySupplyG"] < reqs["proteinPrimaryNeedG"]:
            pen += (((reqs["proteinPrimaryNeedG"] - ev["proteinPrimarySupplyG"]) / 100.0) ** 2) * 5000
        if ev["proteinSecondarySupplyG"] < reqs["proteinSecondaryNeedG"]:
            pen += (((reqs["proteinSecondaryNeedG"] - ev["proteinSecondarySupplyG"]) / 100.0) ** 2) * 4000
        if ev["caSupplyG"] < reqs["caNeedG"]:
            pen += (((reqs["caNeedG"] - ev["caSupplyG"]) / 20.0) ** 2) * 5000
        if ev["pSupplyG"] < reqs["pNeedG"]:
            pen += (((reqs["pNeedG"] - ev["pSupplyG"]) / 20.0) ** 2) * 5000
        if ev["starchPctDm"] > reqs["maxStarchPctDm"]:
            pen += ((ev["starchPctDm"] - reqs["maxStarchPctDm"]) ** 2) * 2000
        if reqs["standard"] == "INRA" and ev["cbPctDm"] < reqs["minCbPctDm"]:
            pen += ((reqs["minCbPctDm"] - ev["cbPctDm"]) ** 2) * 2000
        if reqs["standard"] == "FEDNA" and ev["adfPctDm"] < reqs["minAdfPctDm"]:
            pen += ((reqs["minAdfPctDm"] - ev["adfPctDm"]) ** 2) * 2000
        if ev["foragePctDm"] < reqs["minForagePctDm"]:
            pen += ((reqs["minForagePctDm"] - ev["foragePctDm"]) ** 2) * 1200
        if ev.get("forageNdfPctDm", 20.0) < reqs.get("minForageNdfPctDm", 19.0):
            pen += ((reqs.get("minForageNdfPctDm", 19.0) - ev.get("forageNdfPctDm", 20.0)) ** 2) * 1400
        if ev.get("eePctDm", 0.0) > reqs.get("maxEePctDm", 5.5):
            pen += ((ev.get("eePctDm", 0.0) - reqs.get("maxEePctDm", 5.5)) ** 2) * 2500
        if ev["pdiGapGPerUf"] is not None and abs(ev["pdiGapGPerUf"]) > reqs["maxPdiGapGPerUf"]:
            pen += ((abs(ev["pdiGapGPerUf"]) - reqs["maxPdiGapGPerUf"]) ** 2) * 80
        if ev["caPRatio"] is not None:
            ca_p_min_safe = reqs["caPMin"] + 0.015
            if ev["caPRatio"] < ca_p_min_safe:
                pen += (((ca_p_min_safe - ev["caPRatio"]) * 10.0) ** 2) * 1200
            if ev["caPRatio"] > reqs["caPMax"]:
                pen += (((ev["caPRatio"] - reqs["caPMax"]) * 10.0) ** 2) * 1200
        return ev["costPerHeadDay"] + pen

    def run_search(seed: Dict[str, float]):
        q = {i.code: (clamp(i, seed.get(i.code, 0.0)) if i.code in active_codes else 0.0) for i in ings}
        reduce_cap(q, False)
        best = objective(q)
        for step in (2.0, 1.0, 0.5, 0.25, 0.1, 0.05, 0.02):
            for _ in range(3):
                for ing in active:
                    s = step * 0.05 if ing.category in ("mineral_cmv", "urea_additive") else step
                    for direction in (-1.0, 1.0):
                        prev = q[ing.code]
                        nxt = clamp(ing, prev + direction * s)
                        if abs(nxt - prev) < 1e-4:
                            continue
                        q[ing.code] = nxt
                        sc = objective(q)
                        if sc < best:
                            best = sc
                        else:
                            q[ing.code] = prev
                if step >= 0.1:
                    for a in active:
                        if a.category in ("mineral_cmv", "urea_additive"):
                            continue
                        prev_a = q[a.code]
                        nxt_a = clamp(a, prev_a - step)
                        if abs(nxt_a - prev_a) < 1e-4:
                            continue
                        for b in active:
                            if a.code == b.code or b.category in ("mineral_cmv", "urea_additive"):
                                continue
                            prev_b = q[b.code]
                            nxt_b = clamp(b, prev_b + step)
                            if abs(nxt_b - prev_b) < 1e-4:
                                continue
                            q[a.code] = nxt_a
                            q[b.code] = nxt_b
                            sc = objective(q)
                            if sc < best:
                                best = sc
                                break
                            q[a.code] = prev_a
                            q[b.code] = prev_b
        return q, best

    seed_cur = {i.code: max(0.0, float(current_qty.get(i.code, 0.0))) for i in ings}
    seed_lean: Dict[str, float] = {}
    for i in ings:
        if i.code not in active_codes:
            seed_lean[i.code] = 0.0
        else:
            lo, hi = bounds(i)
            seed_lean[i.code] = lo if i.category == "forage" else min(hi, max(lo, (lo + hi) * 0.35))

    q1, s1 = run_search(seed_cur)
    q2, s2 = run_search(seed_lean)
    best_q = q2 if s2 < s1 else q1
    for k in list(best_q.keys()):
        best_q[k] = _r(best_q[k], 2)

    # Verrou final après arrondi : garantit strictement <= 100 %
    def _cur_in() -> float:
        return _evaluate(p, reqs, ings, best_q)["intakeEffective"]

    if _cur_in() > reqs["maxIntake"]:
        for allow_min in (False, True):
            bulky = sorted([i for i in active if _intake_coeff_as_fed(i, reqs) > 0], key=lambda x: _intake_coeff_as_fed(x, reqs), reverse=True)
            for _ in range(2000):
                if _cur_in() <= reqs["maxIntake"]:
                    break
                trimmed = False
                for ing in bulky:
                    min_a = 0.0 if allow_min else bounds(ing)[0]
                    if best_q[ing.code] - min_a >= 0.01:
                        best_q[ing.code] = _r(max(min_a, best_q[ing.code] - 0.01), 2)
                        trimmed = True
                        break
                if not trimmed:
                    break
            if _cur_in() <= reqs["maxIntake"]:
                break

    ev_h = _evaluate(p, reqs, ings, best_q)
    return best_q, "heuristic_fallback", _diag_from_ev(ev_h)


@router.post("/evaluate")
def compute_evaluate(payload: ComputeEvaluateIn, _: User = Depends(get_current_user)):
    """Calcul protégé côté serveur (INRA 2018 / FEDNA 2019)."""
    reqs = _calc_requirements(payload.profile, payload.standard)
    ev = _evaluate(payload.profile, reqs, payload.ingredients, payload.quantities)
    return {"requirements": reqs, "evaluation": ev}


@router.post("/optimize")
def compute_optimize(payload: ComputeOptimizeIn, _: User = Depends(get_current_user)):
    """Optimisation protégée côté serveur (Simplexe PuLP/CBC + plafond CI strict <= 100 %)."""
    reqs = _calc_requirements(payload.profile, payload.standard)
    opt_qty, solver_method, solver_diag = _optimize(
        payload.profile, reqs, payload.ingredients, payload.quantities, payload.constraints
    )
    ev = _evaluate(payload.profile, reqs, payload.ingredients, opt_qty)
    ev["solverMethod"] = solver_method
    if solver_diag:
        ev["solverDiagnostic"] = solver_diag
    return {"requirements": reqs, "quantities": opt_qty, "evaluation": ev}
