from __future__ import annotations

from datetime import date, datetime
from typing import Dict, List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

PriceUnit = Literal["kg", "quintal", "ton"]
ConstraintUnit = Literal["kg_as_fed", "kg_dm", "pct_dm"]
SpeciesLiteral = Literal["dairy_cattle", "beef_cattle", "sheep", "goat"]
LactationLiteral = Literal["early", "mid", "late", "dry", "none"]
CategoryLiteral = Literal["forage", "concentrate", "byproduct", "mineral_cmv", "urea_additive"]


class RegisterIn(BaseModel):
    company_name: str = Field(..., min_length=2, max_length=150)
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=8)
    accepted_terms: bool = False


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    tenant_name: str
    currency: str = "DZD"
    user_name: str
    role: str


class FarmIn(BaseModel):
    name: str = Field(..., max_length=150)
    region: Optional[str] = Field(None, max_length=100)
    contact_name: Optional[str] = Field(None, max_length=150)
    contact_phone: Optional[str] = Field(None, max_length=40)


class FarmOut(FarmIn):
    id: UUID


class AnimalGroupIn(BaseModel):
    farm_id: Optional[UUID] = None
    name: str = Field(..., max_length=150)
    species: SpeciesLiteral = "dairy_cattle"
    head_count: int = Field(1, ge=1)
    live_weight_kg: float = Field(..., gt=0)
    parity_multiparous: bool = True
    milk_yield_l: float = Field(0.0, ge=0)
    fat_g_l: float = Field(38.0, ge=0)
    protein_g_l: float = Field(32.0, ge=0)
    lactation_stage: LactationLiteral = "mid"
    target_adg_g: float = Field(0.0, ge=0)
    activity_factor: float = Field(1.10, ge=0.8, le=1.5)


class AnimalGroupOut(AnimalGroupIn):
    id: UUID
    computed_requirements: Dict[str, object]


class IngredientCreateIn(BaseModel):
    code: str = Field(..., max_length=50)
    name: str = Field(..., max_length=150)
    category: CategoryLiteral
    dm_pct: float = Field(..., gt=0, le=100)
    ufl: float = Field(0.0, ge=0)
    ufv: float = Field(0.0, ge=0)
    pdin_g: float = Field(0.0, ge=0)
    pdie_g: float = Field(0.0, ge=0)
    uel: float = Field(0.0, ge=0)
    ueb: float = Field(0.0, ge=0)
    uem: float = Field(0.0, ge=0)
    crude_fiber_pct: float = Field(0.0, ge=0)
    ndf_pct: float = Field(0.0, ge=0)
    starch_pct: float = Field(0.0, ge=0)
    ca_g: float = Field(0.0, ge=0)
    p_g: float = Field(0.0, ge=0)
    price_dzd_kg: float = Field(0.0, ge=0)


class IngredientOut(BaseModel):
    id: UUID
    code: str
    name: str
    category: str
    is_global: bool
    dm_pct: float
    ufl: float
    ufv: float
    pdin_g: float
    pdie_g: float
    uel: float
    ueb: float
    uem: float
    crude_fiber_pct: float
    ndf_pct: float
    starch_pct: float
    ca_g: float
    p_g: float
    current_price_dzd_kg: float = 0.0
    price_effective_from: Optional[date] = None


class IngredientDuplicateIn(BaseModel):
    new_code: str = Field(..., max_length=50)
    new_name: str = Field(..., max_length=150)
    dm_pct: Optional[float] = Field(None, gt=0, le=100)
    ufl: Optional[float] = Field(None, ge=0)
    pdin_g: Optional[float] = Field(None, ge=0)
    pdie_g: Optional[float] = Field(None, ge=0)


class BulkPriceItem(BaseModel):
    ingredient_id: UUID
    price: float = Field(..., ge=0)
    unit: PriceUnit = "kg"
    effective_from: Optional[date] = None


class BulkPriceUpdateIn(BaseModel):
    items: List[BulkPriceItem] = Field(..., min_length=1, max_length=500)


class SimulationLineIn(BaseModel):
    ingredient_id: UUID
    qty_as_fed_kg: float = Field(..., ge=0)


class SimulationRequest(BaseModel):
    animal_group_id: UUID
    name: str = Field("Simulation manuelle", max_length=150)
    items: List[SimulationLineIn] = Field(..., min_length=1)
    substitution_rate: float = Field(0.45, ge=0.0, le=1.5)
    save: bool = False


class OptimizationConstraintIn(BaseModel):
    ingredient_id: UUID
    min_value: Optional[float] = Field(None, ge=0)
    max_value: Optional[float] = Field(None, ge=0)
    unit: ConstraintUnit = "kg_as_fed"


class OptimizationRequest(BaseModel):
    animal_group_id: UUID
    name: str = Field("Ration optimisée", max_length=150)
    ingredient_ids: List[UUID] = Field(..., min_length=2)
    constraints: List[OptimizationConstraintIn] = Field(default_factory=list)
    substitution_rate: float = Field(0.45, ge=0.0, le=1.5)
    save: bool = False


class RationResponse(BaseModel):
    ration_id: Optional[UUID] = None
    currency: str = "DZD"
    solver_status: str
    is_optimal: bool
    message: str
    requirements: Dict[str, object]
    evaluation: Optional[Dict[str, object]] = None


class RationSummaryOut(BaseModel):
    id: UUID
    name: str
    mode: str
    solver_status: Optional[str]
    total_as_fed_kg: Optional[float]
    total_dm_kg: Optional[float]
    cost_per_head_day: Optional[float]
    cost_per_liter_milk: Optional[float]
    currency_snapshot: str
    created_at: datetime
