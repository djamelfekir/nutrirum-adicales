from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Literal, Optional, Sequence


class Species(str, Enum):
    DAIRY_CATTLE = "dairy_cattle"
    BEEF_CATTLE = "beef_cattle"
    SHEEP = "sheep"
    GOAT = "goat"


class LactationStage(str, Enum):
    EARLY = "early"
    MID = "mid"
    LATE = "late"
    DRY = "dry"
    NONE = "none"


ConstraintUnit = Literal["kg_as_fed", "kg_dm", "pct_dm"]


@dataclass(frozen=True)
class AnimalProfile:
    name: str
    species: Species
    head_count: int
    live_weight_kg: float
    activity_factor: float = 1.10
    parity_multiparous: bool = True
    milk_yield_l: float = 0.0
    fat_g_l: float = 38.0
    protein_g_l: float = 32.0
    lactation_stage: LactationStage = LactationStage.MID
    target_adg_g: float = 0.0
    animal_category: Optional[str] = None
    young_bull_type: Optional[str] = None
    body_condition_score: float = 2.5


@dataclass(frozen=True)
class NutritionalRequirements:
    energy_unit: Literal["UFL", "UFV"]
    energy_need: float
    pdi_need_g: float
    ca_need_g: float
    p_need_g: float
    ue_unit: Literal["UEL", "UEB", "UEM"]
    max_ue: float
    min_forage_pct_dm: float
    min_cb_pct_dm: float
    min_ndf_pct_dm: float
    max_starch_pct_dm: float
    max_pdi_gap_g_per_uf: float = 15.0
    ca_p_min: float = 1.30
    ca_p_max: float = 2.20


@dataclass(frozen=True)
class Ingredient:
    code: str
    name: str
    category: Literal["forage", "concentrate", "byproduct", "mineral_cmv", "urea_additive"]
    dm_pct: float
    price_per_kg_as_fed: float  # DZD / kg brut
    ufl: float = 0.0
    ufv: float = 0.0
    pdin_g: float = 0.0
    pdie_g: float = 0.0
    uel: float = 0.0
    ueb: float = 0.0
    uem: float = 0.0
    crude_fiber_pct: float = 0.0
    ndf_pct: float = 0.0
    starch_pct: float = 0.0
    ca_g: float = 0.0
    p_g: float = 0.0

    @property
    def dm_fraction(self) -> float:
        if not (0 < self.dm_pct <= 100):
            raise ValueError(f"dm_pct invalide pour {self.code}: {self.dm_pct}")
        return self.dm_pct / 100.0

    @property
    def price_per_kg_dm(self) -> float:
        return self.price_per_kg_as_fed / self.dm_fraction

    def energy_value(self, unit: Literal["UFL", "UFV"]) -> float:
        return self.ufl if unit == "UFL" else self.ufv

    def ue_value(self, unit: Literal["UEL", "UEB", "UEM"]) -> float:
        if unit == "UEL":
            return self.uel
        return self.ueb if unit == "UEB" else self.uem


@dataclass(frozen=True)
class IngredientConstraint:
    ingredient_code: str
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    unit: ConstraintUnit = "kg_as_fed"


@dataclass
class Alert:
    level: Literal["info", "warning", "critical"]
    code: str
    message: str


@dataclass
class RationLineResult:
    code: str
    name: str
    qty_as_fed_kg: float
    qty_dm_kg: float
    pct_dm: float
    cost_per_head_day: float
    batch_as_fed_kg: float


@dataclass
class RationEvaluation:
    lines: List[RationLineResult]
    total_as_fed_kg: float
    total_dm_kg: float
    energy_supply: float
    pdin_supply_g: float
    pdie_supply_g: float
    ue_effective: float
    forage_pct_dm: float
    cb_pct_dm: float
    ndf_pct_dm: float
    starch_pct_dm: float
    ca_supply_g: float
    p_supply_g: float
    ca_p_ratio: Optional[float]
    pdi_gap_g_per_uf: Optional[float]
    coverage_pct: Dict[str, float]
    cost_per_head_day: float
    cost_per_batch_day: float
    cost_per_liter_milk: Optional[float]
    alerts: List[Alert] = field(default_factory=list)


@dataclass
class OptimizationResult:
    status: str
    is_optimal: bool
    evaluation: Optional[RationEvaluation]
    message: str = ""


def calculate_requirements(profile: AnimalProfile) -> NutritionalRequirements:
    """Calcule les besoins journaliers (INRA) et la Capacité d'Ingestion (CI)."""
    lw = profile.live_weight_kg
    mw = lw ** 0.75

    if profile.species == Species.DAIRY_CATTLE:
        # INRA 2018 (Chap. 17, éq. 17.9, 17.11, 17.36)
        inra_iact = 0.95 if profile.activity_factor <= 1.0 else (1.0 if profile.activity_factor <= 1.1 else 1.1)
        ufl_maint = 0.0536 * mw * inra_iact
        pdi_maint = 3.25 * mw
        ca_maint = 0.06 * lw
        p_maint = 0.045 * lw

        nec = min(5.0, max(0.0, profile.body_condition_score))
        if profile.lactation_stage == LactationStage.DRY:
            ufl_prod = 1.6
            pdi_prod = 180.0
            ca_prod = 20.0
            p_prod = 10.0
            ci_uel = max(5.0, (14.25 + 0.015 * (lw - 600.0) + (2.5 - nec)) * 0.88 * (0.95 if not profile.parity_multiparous else 1.0))
        else:
            milk = profile.milk_yield_l
            ufl_per_l = 0.42 + 0.0053 * (profile.fat_g_l - 40.0) + 0.0032 * (profile.protein_g_l - 31.0)
            ufl_prod = milk * ufl_per_l
            pdi_prod = milk * (1.56 * profile.protein_g_l)
            ca_prod = milk * 3.5
            p_prod = milk * 1.8

            stage_factor = 0.85 if profile.lactation_stage == LactationStage.EARLY else 1.00
            parity_factor = 1.00 if profile.parity_multiparous else 0.90
            ci_uel = max(5.0, (14.25 + 0.015 * (lw - 600.0) + 0.11 * milk + (2.5 - nec)) * stage_factor * parity_factor)

        return NutritionalRequirements(
            energy_unit="UFL",
            energy_need=round(ufl_maint + ufl_prod, 2),
            pdi_need_g=round(pdi_maint + pdi_prod, 1),
            ca_need_g=round(ca_maint + ca_prod, 1),
            p_need_g=round(p_maint + p_prod, 1),
            ue_unit="UEL",
            max_ue=round(ci_uel, 2),
            min_forage_pct_dm=45.0,
            min_cb_pct_dm=15.0,
            min_ndf_pct_dm=30.0,
            max_starch_pct_dm=25.0,
        )

    if profile.species == Species.BEEF_CATTLE:
        adg_kg = profile.target_adg_g / 1000.0
        cat_key = profile.animal_category or "young_bull"
        yb_params = {
            "beef_ref": (0.284, 0.54),
            "beef_limited": (0.220, 0.57),
            "beef_high": (0.233, 0.575),
            "dairy": (0.157, 0.652),
            "dairy_cross": (0.200, 0.60),
        }
        ufv_maint = (1.4 + 0.6 * (lw / 100.0)) * profile.activity_factor * 0.93
        ufv_gain = (2.1 * adg_kg + 1.1 * (adg_kg ** 2)) * (lw / 400.0) ** 0.75
        pdi_maint = 3.25 * mw
        pdi_gain = 320.0 * adg_kg
        ca_need = 0.06 * lw + 18.0 * adg_kg
        p_need = 0.045 * lw + 10.0 * adg_kg
        if cat_key == "young_bull":
            itype, exp_c = yb_params.get(profile.young_bull_type or "dairy_cross", (0.200, 0.60))
            ci_ueb = itype * (lw ** exp_c)
        elif cat_key == "steer":
            ci_ueb = 0.2205 * (lw ** 0.60)
        elif cat_key == "cull_cow":
            nec = min(5.0, max(0.0, profile.body_condition_score))
            ci_ueb = max(4.0, 3.2 + 0.015 * lw - 0.002 * lw * (nec - 2.5))
        else:
            ci_ueb = 0.082 * mw

        return NutritionalRequirements(
            energy_unit="UFV",
            energy_need=round(ufv_maint + ufv_gain, 2),
            pdi_need_g=round(pdi_maint + pdi_gain, 1),
            ca_need_g=round(ca_need, 1),
            p_need_g=round(p_need, 1),
            ue_unit="UEB",
            max_ue=round(ci_ueb, 2),
            min_forage_pct_dm=25.0,
            min_cb_pct_dm=12.0,
            min_ndf_pct_dm=24.0,
            max_starch_pct_dm=35.0,
        )

    if profile.species == Species.GOAT:
        # Caprin laitier — formules exactes INRA 2007/2010 (p. 322–327, Tab. 11.3 & 11.9) : en UEL
        milk = max(0.0, profile.milk_yield_l)
        ufl_maint = max(0.2, 0.79 + 0.01 * (lw - 60.0)) * profile.activity_factor
        ufl_milk = milk * (0.40 + 0.0055 * (profile.fat_g_l - 35.0) + 0.0033 * (profile.protein_g_l - 31.0))
        pdi_maint = max(15.0, 50.0 + 0.62 * (lw - 60.0))
        pdi_milk = 45.0 * milk
        ci_uel = max(0.5, 1.30 + 0.016 * (lw - 60.0) + 0.24 * milk)
        return NutritionalRequirements(
            energy_unit="UFL",
            energy_need=round(ufl_maint + ufl_milk, 2),
            pdi_need_g=round(pdi_maint + pdi_milk, 1),
            ca_need_g=round(0.08 * lw + milk * 3.8, 1),
            p_need_g=round(0.055 * lw + milk * 2.1, 1),
            ue_unit="UEL",
            max_ue=round(ci_uel, 2),
            min_forage_pct_dm=40.0,
            min_cb_pct_dm=14.0,
            min_ndf_pct_dm=28.0,
            max_starch_pct_dm=25.0,
        )

    milk = max(0.0, profile.milk_yield_l)
    adg_g = max(0.0, profile.target_adg_g)
    adg_kg_small = adg_g / 1000.0
    sheep_cat = profile.animal_category or "lamb"
    if sheep_cat == "lamb":
        # Agneaux — modèle INRA 2018 en UFV (Chap. 20, Tab. 20.3)
        return NutritionalRequirements(
            energy_unit="UFV",
            energy_need=round(0.018 * lw + 0.20 * (adg_g / 100.0), 2),
            pdi_need_g=round(1.56 * lw + 26.7 * (adg_g / 100.0), 1),
            ca_need_g=round(0.08 * lw + 8.0 * adg_kg_small, 1),
            p_need_g=round(0.055 * lw + 4.5 * adg_kg_small, 1),
            ue_unit="UEM",
            max_ue=round(0.075 * mw, 2),
            min_forage_pct_dm=20.0,
            min_cb_pct_dm=10.0,
            min_ndf_pct_dm=22.0,
            max_starch_pct_dm=38.0,
        )
    sheep_ue_map = {"ram": 0.081, "cull_ewe": 0.081}
    ue_factor = sheep_ue_map.get(sheep_cat, 0.081)
    ram_mult = 1.10 if sheep_cat == "ram" else 1.0
    ufl_maint = (0.0345 * mw) * profile.activity_factor * ram_mult
    ufl_milk = milk * (0.44 * (0.4 + 0.015 * profile.fat_g_l))
    ufl_gain = adg_kg_small * 2.2
    pdi_need = (2.5 * mw * ram_mult) + milk * (1.56 * profile.protein_g_l) + adg_kg_small * 310.0
    ca_need = 0.08 * lw + milk * 3.8 + adg_kg_small * 8.0
    p_need = 0.055 * lw + milk * 2.1 + adg_kg_small * 4.5
    ci_uem = (ue_factor * mw) + (0.35 * milk)

    return NutritionalRequirements(
        energy_unit="UFL",
        energy_need=round(ufl_maint + ufl_milk + ufl_gain, 2),
        pdi_need_g=round(pdi_need, 1),
        ca_need_g=round(ca_need, 1),
        p_need_g=round(p_need, 1),
        ue_unit="UEM",
        max_ue=round(ci_uem, 2),
        min_forage_pct_dm=30.0,
        min_cb_pct_dm=12.0,
        min_ndf_pct_dm=25.0,
        max_starch_pct_dm=30.0,
    )


def _effective_ue_coeff(ing: Ingredient, ue_unit: Literal["UEL", "UEB", "UEM"], substitution_rate: float) -> float:
    if ing.category == "forage":
        return ing.ue_value(ue_unit)
    if ing.category in ("concentrate", "byproduct"):
        return substitution_rate
    return 0.0


def evaluate_ration(
    profile: AnimalProfile,
    requirements: NutritionalRequirements,
    ingredients: Sequence[Ingredient],
    as_fed_quantities_kg: Dict[str, float],
    substitution_rate: float = 0.45,
) -> RationEvaluation:
    lines: List[RationLineResult] = []
    total_as_fed = 0.0
    total_dm = 0.0
    energy_supply = 0.0
    pdin_supply = 0.0
    pdie_supply = 0.0
    ue_eff = 0.0
    forage_dm = 0.0
    cb_sum = 0.0
    ndf_sum = 0.0
    starch_sum = 0.0
    ca_supply = 0.0
    p_supply = 0.0
    cost_day = 0.0

    dm_map: Dict[str, float] = {}
    for ing in ingredients:
        qty_brut = max(0.0, float(as_fed_quantities_kg.get(ing.code, 0.0)))
        qty_dm = qty_brut * ing.dm_fraction
        dm_map[ing.code] = qty_dm
        total_as_fed += qty_brut
        total_dm += qty_dm

    for ing in ingredients:
        qty_brut = max(0.0, float(as_fed_quantities_kg.get(ing.code, 0.0)))
        qty_dm = dm_map[ing.code]
        if qty_brut <= 0.0:
            continue

        pct_dm = (qty_dm / total_dm * 100.0) if total_dm > 0 else 0.0
        line_cost = qty_brut * ing.price_per_kg_as_fed
        cost_day += line_cost

        energy_supply += qty_dm * ing.energy_value(requirements.energy_unit)
        pdin_supply += qty_dm * ing.pdin_g
        pdie_supply += qty_dm * ing.pdie_g
        ue_eff += qty_dm * _effective_ue_coeff(ing, requirements.ue_unit, substitution_rate)

        if ing.category == "forage":
            forage_dm += qty_dm
        cb_sum += qty_dm * ing.crude_fiber_pct
        ndf_sum += qty_dm * ing.ndf_pct
        starch_sum += qty_dm * ing.starch_pct
        ca_supply += qty_dm * ing.ca_g
        p_supply += qty_dm * ing.p_g

        lines.append(
            RationLineResult(
                code=ing.code,
                name=ing.name,
                qty_as_fed_kg=round(qty_brut, 3),
                qty_dm_kg=round(qty_dm, 3),
                pct_dm=round(pct_dm, 1),
                cost_per_head_day=round(line_cost, 2),
                batch_as_fed_kg=round(qty_brut * profile.head_count, 2),
            )
        )

    forage_pct = (forage_dm / total_dm * 100.0) if total_dm > 0 else 0.0
    cb_pct = (cb_sum / total_dm) if total_dm > 0 else 0.0
    ndf_pct = (ndf_sum / total_dm) if total_dm > 0 else 0.0
    starch_pct = (starch_sum / total_dm) if total_dm > 0 else 0.0
    ca_p_ratio = (ca_supply / p_supply) if p_supply > 0 else None
    pdi_gap = ((pdin_supply - pdie_supply) / energy_supply) if energy_supply > 0 else None

    coverage = {
        requirements.energy_unit: round(energy_supply / requirements.energy_need * 100.0, 1) if requirements.energy_need > 0 else 0.0,
        "PDIN": round(pdin_supply / requirements.pdi_need_g * 100.0, 1) if requirements.pdi_need_g > 0 else 0.0,
        "PDIE": round(pdie_supply / requirements.pdi_need_g * 100.0, 1) if requirements.pdi_need_g > 0 else 0.0,
        "Ca": round(ca_supply / requirements.ca_need_g * 100.0, 1) if requirements.ca_need_g > 0 else 0.0,
        "P": round(p_supply / requirements.p_need_g * 100.0, 1) if requirements.p_need_g > 0 else 0.0,
        requirements.ue_unit: round(ue_eff / requirements.max_ue * 100.0, 1) if requirements.max_ue > 0 else 0.0,
    }

    alerts: List[Alert] = []
    if ue_eff > requirements.max_ue:
        alerts.append(Alert("critical", "CI_EXCEEDED", f"Encombrement dépassé ({ue_eff:.2f} > {requirements.max_ue:.2f} {requirements.ue_unit})."))
    if total_dm > 0 and starch_pct > requirements.max_starch_pct_dm:
        alerts.append(Alert("critical", "ACIDOSIS_STARCH", f"Risque d'acidose : amidon élevé ({starch_pct:.1f}% MS > {requirements.max_starch_pct_dm:.1f}%)."))
    if total_dm > 0 and cb_pct < requirements.min_cb_pct_dm:
        alerts.append(Alert("critical", "LOW_CB_FIBER", f"Déficit en cellulose brute ({cb_pct:.1f}% MS < {requirements.min_cb_pct_dm:.1f}%)."))
    if total_dm > 0 and ndf_pct < requirements.min_ndf_pct_dm:
        alerts.append(Alert("warning", "LOW_NDF", f"NDF bas ({ndf_pct:.1f}% MS < {requirements.min_ndf_pct_dm:.1f}%)."))
    if pdi_gap is not None and abs(pdi_gap) > requirements.max_pdi_gap_g_per_uf:
        direction = "excès PDIN (perte azotée)" if pdi_gap > 0 else "excès PDIE"
        alerts.append(Alert("warning", "PDI_IMBALANCE", f"Déséquilibre PDIN/PDIE ({pdi_gap:+.1f} g/{requirements.energy_unit}) : {direction}."))
    if ca_p_ratio is not None and not (requirements.ca_p_min <= ca_p_ratio <= requirements.ca_p_max):
        alerts.append(Alert("warning", "CA_P_RATIO", f"Rapport Ca/P hors cible ({ca_p_ratio:.2f}, idéal {requirements.ca_p_min}-{requirements.ca_p_max})."))

    cost_per_liter = (cost_day / profile.milk_yield_l) if profile.milk_yield_l > 0 else None

    return RationEvaluation(
        lines=lines,
        total_as_fed_kg=round(total_as_fed, 2),
        total_dm_kg=round(total_dm, 2),
        energy_supply=round(energy_supply, 2),
        pdin_supply_g=round(pdin_supply, 1),
        pdie_supply_g=round(pdie_supply, 1),
        ue_effective=round(ue_eff, 2),
        forage_pct_dm=round(forage_pct, 1),
        cb_pct_dm=round(cb_pct, 1),
        ndf_pct_dm=round(ndf_pct, 1),
        starch_pct_dm=round(starch_pct, 1),
        ca_supply_g=round(ca_supply, 1),
        p_supply_g=round(p_supply, 1),
        ca_p_ratio=round(ca_p_ratio, 2) if ca_p_ratio is not None else None,
        pdi_gap_g_per_uf=round(pdi_gap, 1) if pdi_gap is not None else None,
        coverage_pct=coverage,
        cost_per_head_day=round(cost_day, 2),
        cost_per_batch_day=round(cost_day * profile.head_count, 2),
        cost_per_liter_milk=round(cost_per_liter, 2) if cost_per_liter is not None else None,
        alerts=alerts,
    )


def optimize_ration(
    profile: AnimalProfile,
    requirements: NutritionalRequirements,
    ingredients: Sequence[Ingredient],
    constraints: Sequence[IngredientConstraint] = (),
    substitution_rate: float = 0.45,
) -> OptimizationResult:
    """Minimise le coût journalier (DZD) via programmation linéaire PuLP (CBC)."""
    import pulp

    ing_by_code = {ing.code: ing for ing in ingredients}
    prob = pulp.LpProblem("Ration_Optimisation_INRA_DZ", pulp.LpMinimize)

    x = {
        ing.code: pulp.LpVariable(f"ms_{ing.code}", lowBound=0.0, cat=pulp.LpContinuous)
        for ing in ingredients
    }

    total_dm = pulp.lpSum(x.values())
    total_energy = pulp.lpSum(ing.energy_value(requirements.energy_unit) * x[ing.code] for ing in ingredients)
    total_pdin = pulp.lpSum(ing.pdin_g * x[ing.code] for ing in ingredients)
    total_pdie = pulp.lpSum(ing.pdie_g * x[ing.code] for ing in ingredients)
    total_ca = pulp.lpSum(ing.ca_g * x[ing.code] for ing in ingredients)
    total_p = pulp.lpSum(ing.p_g * x[ing.code] for ing in ingredients)
    total_ue = pulp.lpSum(
        _effective_ue_coeff(ing, requirements.ue_unit, substitution_rate) * x[ing.code]
        for ing in ingredients
    )
    total_forage_dm = pulp.lpSum(x[ing.code] for ing in ingredients if ing.category == "forage")

    prob += (
        pulp.lpSum(ing.price_per_kg_dm * x[ing.code] for ing in ingredients),
        "Cout_Journalier_DZD",
    )

    prob += (total_energy >= requirements.energy_need, f"Min_{requirements.energy_unit}")
    prob += (total_pdin >= requirements.pdi_need_g, "Min_PDIN")
    prob += (total_pdie >= requirements.pdi_need_g, "Min_PDIE")
    prob += (total_ca >= requirements.ca_need_g, "Min_Ca")
    prob += (total_p >= requirements.p_need_g, "Min_P")
    prob += (total_ue <= requirements.max_ue, f"Max_CI_{requirements.ue_unit}")

    prob += (total_forage_dm - (requirements.min_forage_pct_dm / 100.0) * total_dm >= 0, "Min_Fourrages_Pct_MS")
    prob += (
        pulp.lpSum(ing.crude_fiber_pct * x[ing.code] for ing in ingredients)
        - requirements.min_cb_pct_dm * total_dm >= 0,
        "Min_CB_Pct_MS",
    )
    prob += (
        pulp.lpSum(ing.ndf_pct * x[ing.code] for ing in ingredients)
        - requirements.min_ndf_pct_dm * total_dm >= 0,
        "Min_NDF_Pct_MS",
    )
    prob += (
        pulp.lpSum(ing.starch_pct * x[ing.code] for ing in ingredients)
        - requirements.max_starch_pct_dm * total_dm <= 0,
        "Max_Amidon_Pct_MS",
    )

    tau = requirements.max_pdi_gap_g_per_uf
    prob += (total_pdin - total_pdie - tau * total_energy <= 0, "Max_PDIN_minus_PDIE")
    prob += (total_pdie - total_pdin - tau * total_energy <= 0, "Max_PDIE_minus_PDIN")

    prob += (total_ca - requirements.ca_p_min * total_p >= 0, "Min_Ratio_Ca_P")
    prob += (total_ca - requirements.ca_p_max * total_p <= 0, "Max_Ratio_Ca_P")

    for c in constraints:
        if c.ingredient_code not in ing_by_code:
            continue
        ing = ing_by_code[c.ingredient_code]
        var = x[ing.code]

        if c.unit == "kg_as_fed":
            if c.min_value is not None:
                prob += (var >= c.min_value * ing.dm_fraction, f"MinBrut_{ing.code}")
            if c.max_value is not None:
                prob += (var <= c.max_value * ing.dm_fraction, f"MaxBrut_{ing.code}")
        elif c.unit == "kg_dm":
            if c.min_value is not None:
                prob += (var >= c.min_value, f"MinMS_{ing.code}")
            if c.max_value is not None:
                prob += (var <= c.max_value, f"MaxMS_{ing.code}")
        elif c.unit == "pct_dm":
            if c.min_value is not None:
                prob += (var - (c.min_value / 100.0) * total_dm >= 0, f"MinPctMS_{ing.code}")
            if c.max_value is not None:
                prob += (var - (c.max_value / 100.0) * total_dm <= 0, f"MaxPctMS_{ing.code}")

    status_code = prob.solve(pulp.PULP_CBC_CMD(msg=False))
    status_name = pulp.LpStatus[status_code]

    if status_code != pulp.LpStatusOptimal:
        return OptimizationResult(
            status=status_name,
            is_optimal=False,
            evaluation=None,
            message=(
                f"Aucune solution réalisable ({status_name}). "
                "Vérifiez les bornes min/max des ingrédients, le plafond d'amidon ou la capacité d'ingestion."
            ),
        )

    as_fed_solution: Dict[str, float] = {}
    for ing in ingredients:
        dm_val = max(0.0, float(pulp.value(x[ing.code]) or 0.0))
        if dm_val > 1e-4:
            as_fed_solution[ing.code] = dm_val / ing.dm_fraction

    evaluation = evaluate_ration(
        profile=profile,
        requirements=requirements,
        ingredients=ingredients,
        as_fed_quantities_kg=as_fed_solution,
        substitution_rate=substitution_rate,
    )

    return OptimizationResult(
        status=status_name,
        is_optimal=True,
        evaluation=evaluation,
        message="Ration optimale calculée au moindre coût (DZD).",
    )
