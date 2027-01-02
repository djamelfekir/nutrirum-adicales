from __future__ import annotations

import math
from typing import Any, Dict, List, Literal, Optional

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


def _calc_requirements(p: ProfilePayload, standard: Literal["INRA", "FEDNA"]) -> Dict[str, Any]:
    lw = p.liveWeightKg
    mw = lw ** 0.75
    nec = min(5.0, max(0.0, p.bodyConditionScore))

    if standard == "FEDNA":
        if p.species == "dairy_cattle":
            enl_maint = 0.08 * mw * p.activityFactor
            milk = 0.0 if p.lactationStage == "dry" else max(0.0, p.milkYieldL)
            enl_per_l = 0.3512 + 0.0962 * (p.fatGL / 10.0)
            enl_prod = 2.7 if p.lactationStage == "dry" else milk * enl_per_l
            pb = 1350.0 if p.lactationStage == "dry" else 5.6 * mw + milk * (1.8 + 0.025 * p.proteinGL) * 32.0
            pdia = 420.0 if p.lactationStage == "dry" else 1.5 * mw + milk * 18.0
            stage_factor = 0.85 if p.lactationStage == "early" else (1.02 if p.lactationStage == "late" else 1.0)
            parity_factor = 1.0 if p.parityMultiparous else 0.92
            fcm4 = milk * (0.4 + 0.015 * p.fatGL)
            max_dm = (
                0.02 * lw * (1.0 if p.parityMultiparous else 0.95)
                if p.lactationStage == "dry"
                else (0.372 * fcm4 + 0.0968 * mw) * stage_factor * parity_factor
            )
            ca = 0.06 * lw + (20.0 if p.lactationStage == "dry" else milk * 3.5)
            ph = 0.045 * lw + (10.0 if p.lactationStage == "dry" else milk * 1.8)
            return {
                "standard": "FEDNA", "energyUnit": "ENl (Mcal)", "energyNeed": _r(enl_maint + enl_prod, 2),
                "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(pb, 0),
                "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(pdia, 0),
                "caNeedG": _r(ca, 1), "pNeedG": _r(ph, 1),
                "intakeUnit": "kg MS", "maxIntake": _r(max_dm, 1),
                "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 28.0, "minAdfPctDm": 18.0,
                "maxStarchPctDm": 26.0, "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.2,
            }
        if p.species == "beef_cattle":
            adg = p.targetAdgG / 1000.0
            cat = p.animalCategory or "young_bull"
            em_maint = 0.115 * mw * p.activityFactor
            em_gain = (4.8 * adg + 2.2 * (adg ** 2)) * ((lw / 400.0) ** 0.75)
            yb_pct = {"beef_ref": 0.0255, "beef_limited": 0.0245, "beef_high": 0.023, "dairy": 0.026, "dairy_cross": 0.028}
            if cat == "young_bull":
                dm_cap = lw * yb_pct.get(p.youngBullType or "dairy_cross", 0.028)
            elif cat == "cull_cow":
                dm_cap = max(6.0, lw * (0.021 - 0.002 * (nec - 2.5)))
            elif cat == "steer":
                dm_cap = lw * 0.024
            else:
                dm_cap = lw * 0.022
            return {
                "standard": "FEDNA", "energyUnit": "EM (Mcal)", "energyNeed": _r(em_maint + em_gain, 2),
                "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(3.4 * mw + 480 * adg, 0),
                "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(1.5 * mw + 190 * adg, 0),
                "caNeedG": _r(0.06 * lw + 18 * adg, 1), "pNeedG": _r(0.045 * lw + 10 * adg, 1),
                "intakeUnit": "kg MS", "maxIntake": _r(max(4.0, dm_cap), 2),
                "minForagePctDm": 22.0, "minCbPctDm": 12.0, "minNdfPctDm": 24.0, "minAdfPctDm": 14.0,
                "maxStarchPctDm": 36.0, "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.3,
            }
        # Ovin / caprin FEDNA
        milk = max(0.0, p.milkYieldL)
        adg = max(0.0, p.targetAdgG) / 1000.0
        dm_cap = max(0.6, lw * (0.032 if p.species == "goat" else 0.028) + 0.32 * milk)
        return {
            "standard": "FEDNA", "energyUnit": "EM (Mcal)",
            "energyNeed": _r(0.11 * mw * p.activityFactor + milk * 1.25 + adg * 5.2, 2),
            "proteinPrimaryLabel": "PB", "proteinPrimaryNeedG": _r(3.2 * mw + milk * 80 + adg * 390, 0),
            "proteinSecondaryLabel": "PDIA", "proteinSecondaryNeedG": _r(1.3 * mw + milk * 35 + adg * 150, 0),
            "caNeedG": _r(0.08 * lw + milk * 3.8 + adg * 8, 1), "pNeedG": _r(0.055 * lw + milk * 2.1 + adg * 4.5, 1),
            "intakeUnit": "kg MS", "maxIntake": _r(dm_cap, 2),
            "minForagePctDm": 35.0 if p.species == "goat" else 28.0, "minCbPctDm": 12.0,
            "minNdfPctDm": 25.0, "minAdfPctDm": 15.0, "maxStarchPctDm": 28.0,
            "maxPdiGapGPerUf": 999.0, "caPMin": 1.3, "caPMax": 2.3,
        }

    # INRA 2018
    if p.species == "dairy_cattle":
        iact = 0.95 if p.activityFactor <= 1.0 else (1.0 if p.activityFactor <= 1.1 else 1.1)
        ufl_maint = 0.0536 * mw * iact
        pdi_maint = 3.25 * mw
        ca_maint = 0.06 * lw
        p_maint = 0.045 * lw
        if p.lactationStage == "dry":
            ci = max(5.0, (14.25 + 0.015 * (lw - 600.0) + (2.5 - nec)) * 0.88 * (1.0 if p.parityMultiparous else 0.95))
            return {
                "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl_maint + 1.6, 2),
                "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi_maint + 180.0, 1),
                "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi_maint + 180.0, 1),
                "caNeedG": _r(ca_maint + 20.0, 1), "pNeedG": _r(p_maint + 10.0, 1),
                "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
                "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 30.0, "minAdfPctDm": 19.0,
                "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
            }
        milk = p.milkYieldL
        ufl_per_l = 0.42 + 0.0053 * (p.fatGL - 40.0) + 0.0032 * (p.proteinGL - 31.0)
        pdi_prod = milk * (1.56 * p.proteinGL)
        stage_f = 0.85 if p.lactationStage == "early" else 1.0
        parity_f = 1.0 if p.parityMultiparous else 0.9
        ci = max(5.0, (14.25 + 0.015 * (lw - 600.0) + 0.11 * milk + (2.5 - nec)) * stage_f * parity_f)
        return {
            "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl_maint + milk * ufl_per_l, 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi_maint + pdi_prod, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi_maint + pdi_prod, 1),
            "caNeedG": _r(ca_maint + milk * 3.5, 1), "pNeedG": _r(p_maint + milk * 1.8, 1),
            "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
            "minForagePctDm": 45.0, "minCbPctDm": 15.0, "minNdfPctDm": 30.0, "minAdfPctDm": 19.0,
            "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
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
        ufv = (1.4 + 0.6 * (lw / 100.0)) * p.activityFactor * 0.93 + (2.1 * adg + 1.1 * (adg ** 2)) * ((lw / 400.0) ** 0.75)
        pdi = 3.25 * mw + 320.0 * adg
        return {
            "standard": "INRA", "energyUnit": "UFV", "energyNeed": _r(ufv, 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
            "caNeedG": _r(0.06 * lw + 18.0 * adg, 1), "pNeedG": _r(0.045 * lw + 10.0 * adg, 1),
            "intakeUnit": "UEB", "maxIntake": _r(ci, 2),
            "minForagePctDm": 25.0, "minCbPctDm": 12.0, "minNdfPctDm": 24.0, "minAdfPctDm": 14.0,
            "maxStarchPctDm": 35.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
        }

    if p.species == "goat":
        milk = max(0.0, p.milkYieldL)
        ufl = max(0.2, 0.79 + 0.01 * (lw - 60.0)) * p.activityFactor + milk * (0.40 + 0.0055 * (p.fatGL - 35.0) + 0.0033 * (p.proteinGL - 31.0))
        pdi = max(15.0, 50.0 + 0.62 * (lw - 60.0)) + 45.0 * milk
        ci = max(0.5, 1.30 + 0.016 * (lw - 60.0) + 0.24 * milk)
        return {
            "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl, 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
            "caNeedG": _r(0.08 * lw + milk * 3.8, 1), "pNeedG": _r(0.055 * lw + milk * 2.1, 1),
            "intakeUnit": "UEL", "maxIntake": _r(ci, 2),
            "minForagePctDm": 40.0, "minCbPctDm": 14.0, "minNdfPctDm": 28.0, "minAdfPctDm": 17.0,
            "maxStarchPctDm": 25.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
        }

    # Sheep INRA 2018
    sheep_cat = p.animalCategory or "lamb"
    adg_g = max(0.0, p.targetAdgG)
    if sheep_cat == "lamb":
        return {
            "standard": "INRA", "energyUnit": "UFV", "energyNeed": _r(0.018 * lw + 0.20 * (adg_g / 100.0), 2),
            "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(1.56 * lw + 26.7 * (adg_g / 100.0), 1),
            "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(1.56 * lw + 26.7 * (adg_g / 100.0), 1),
            "caNeedG": _r(0.08 * lw + 8.0 * (adg_g / 1000.0), 1), "pNeedG": _r(0.055 * lw + 4.5 * (adg_g / 1000.0), 1),
            "intakeUnit": "UEM", "maxIntake": _r(0.075 * mw, 2),
            "minForagePctDm": 20.0, "minCbPctDm": 10.0, "minNdfPctDm": 22.0, "minAdfPctDm": 13.0,
            "maxStarchPctDm": 38.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
        }
    ram_mult = 1.10 if sheep_cat == "ram" else 1.0
    milk = max(0.0, p.milkYieldL)
    adg = adg_g / 1000.0
    ufl = 0.0345 * mw * p.activityFactor * ram_mult + milk * (0.44 * (0.4 + 0.015 * p.fatGL)) + adg * 2.2
    pdi = 2.5 * mw * ram_mult + milk * (1.56 * p.proteinGL) + adg * 310.0
    return {
        "standard": "INRA", "energyUnit": "UFL", "energyNeed": _r(ufl, 2),
        "proteinPrimaryLabel": "PDIN", "proteinPrimaryNeedG": _r(pdi, 1),
        "proteinSecondaryLabel": "PDIE", "proteinSecondaryNeedG": _r(pdi, 1),
        "caNeedG": _r(0.08 * lw + milk * 3.8 + adg * 8.0, 1), "pNeedG": _r(0.055 * lw + milk * 2.1 + adg * 4.5, 1),
        "intakeUnit": "UEM", "maxIntake": _r(0.081 * mw + 0.35 * milk, 2),
        "minForagePctDm": 30.0, "minCbPctDm": 12.0, "minNdfPctDm": 25.0, "minAdfPctDm": 15.0,
        "maxStarchPctDm": 30.0, "maxPdiGapGPerUf": 15.0, "caPMin": 1.3, "caPMax": 2.2,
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
    total_as_fed = total_dm = energy = p1 = p2 = intake = forage_dm = 0.0
    cb_sum = ndf_sum = adf_sum = starch_sum = ca = ph = cost = 0.0
    na_sum = k_sum = cl_sum = s_sum = 0.0
    lines: List[Dict[str, Any]] = []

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
        cb_sum += dm * ing.crudeFiberPct
        ndf_sum += dm * ing.ndfPct
        adf_sum += dm * ing.adfPct
        starch_sum += dm * ing.starchPct
        ca += dm * ing.caG
        ph += dm * ing.pG
        na_sum += dm * (ing.naG or 0.0)
        k_sum += dm * (ing.kG or 0.0)
        cl_sum += dm * (ing.clG or 0.0)
        s_sum += dm * (ing.sG or 0.0)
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
    cb_pct = (cb_sum / total_dm) if total_dm > 0 else 0.0
    ndf_pct = (ndf_sum / total_dm) if total_dm > 0 else 0.0
    adf_pct = (adf_sum / total_dm) if total_dm > 0 else 0.0
    starch_pct = (starch_sum / total_dm) if total_dm > 0 else 0.0
    ca_p = (ca / ph) if ph > 0 else None
    pdi_gap = ((p1 - p2) / energy) if (reqs["standard"] == "INRA" and energy > 0) else None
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

    return {
        "totalAsFedKg": _r(total_as_fed, 2), "totalDmKg": _r(total_dm, 2),
        "energySupply": _r(energy, 2), "proteinPrimarySupplyG": _r(p1, 1), "proteinSecondarySupplyG": _r(p2, 1),
        "intakeEffective": _r(intake, 2), "foragePctDm": _r(forage_pct, 1),
        "cbPctDm": _r(cb_pct, 1), "ndfPctDm": _r(ndf_pct, 1), "adfPctDm": _r(adf_pct, 1),
        "starchPctDm": _r(starch_pct, 1), "caSupplyG": _r(ca, 1), "pSupplyG": _r(ph, 1),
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
) -> Dict[str, float]:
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

    return best_q


@router.post("/evaluate")
def compute_evaluate(payload: ComputeEvaluateIn, _: User = Depends(get_current_user)):
    """Calcul protégé côté serveur (INRA 2018 / FEDNA 2019)."""
    reqs = _calc_requirements(payload.profile, payload.standard)
    ev = _evaluate(payload.profile, reqs, payload.ingredients, payload.quantities)
    return {"requirements": reqs, "evaluation": ev}


@router.post("/optimize")
def compute_optimize(payload: ComputeOptimizeIn, _: User = Depends(get_current_user)):
    """Optimisation protégée côté serveur (plafond CI strict <= 100 %)."""
    reqs = _calc_requirements(payload.profile, payload.standard)
    opt_qty = _optimize(payload.profile, reqs, payload.ingredients, payload.quantities, payload.constraints)
    ev = _evaluate(payload.profile, reqs, payload.ingredients, opt_qty)
    return {"requirements": reqs, "quantities": opt_qty, "evaluation": ev}
