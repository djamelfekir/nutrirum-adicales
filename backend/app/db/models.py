from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


user_role_enum = SAEnum("super_admin", "admin", "nutritionist", "sales_rep", "farmer", name="user_role", create_type=False)
plan_enum = SAEnum("free", "pro", "enterprise", name="subscription_plan", create_type=False)
species_enum = SAEnum("dairy_cattle", "beef_cattle", "sheep", "goat", name="species_type", create_type=False)
lactation_enum = SAEnum("early", "mid", "late", "dry", "none", name="lactation_stage", create_type=False)
category_enum = SAEnum(
    "forage", "concentrate", "byproduct", "mineral_cmv", "urea_additive",
    name="ingredient_category", create_type=False,
)
ration_mode_enum = SAEnum("manual", "optimization", name="ration_mode", create_type=False)
ration_status_enum = SAEnum("draft", "validated", "archived", name="ration_status", create_type=False)
constraint_unit_enum = SAEnum("kg_as_fed", "kg_dm", "pct_dm", name="constraint_unit", create_type=False)
standard_enum = SAEnum("INRA", "FEDNA", name="nutrition_standard", create_type=False)
verification_enum = SAEnum("pending", "verified", name="verification_status", create_type=False)


class Tenant(Base):
    __tablename__ = "tenants"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(150), nullable=False, default="Sarl Adicales Algerie")
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="DZD", server_default="DZD")
    default_standard: Mapped[str] = mapped_column(standard_enum, nullable=False, default="INRA", server_default="INRA")
    plan: Mapped[str] = mapped_column(plan_enum, nullable=False, default="free", server_default="free")
    plan_started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    plan_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    locale: Mapped[str] = mapped_column(String(10), nullable=False, default="fr-DZ", server_default="fr-DZ")
    logo_url: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    role: Mapped[str] = mapped_column(user_role_enum, nullable=False, default="nutritionist")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    last_login_ip: Mapped[Optional[str]] = mapped_column(String(64))
    last_latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    last_longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    last_location_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    total_active_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    active_session_id: Mapped[Optional[str]] = mapped_column(String(64))
    active_mobile_session_id: Mapped[Optional[str]] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class UserLoginEvent(Base):
    __tablename__ = "user_login_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ip_address: Mapped[Optional[str]] = mapped_column(String(64))
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    logged_in_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Farm(Base):
    __tablename__ = "farms"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    region: Mapped[Optional[str]] = mapped_column(String(100))
    contact_name: Mapped[Optional[str]] = mapped_column(String(150))
    contact_phone: Mapped[Optional[str]] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Ingredient(Base):
    __tablename__ = "ingredients"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"))
    is_global: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    source_ingredient_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("ingredients.id", ondelete="SET NULL"))
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(category_enum, nullable=False)
    inra_ref_code: Mapped[Optional[str]] = mapped_column(String(30))

    dm_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    ufl: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    ufv: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    pdin_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    pdie_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    uel: Mapped[Decimal] = mapped_column(Numeric(5, 3), nullable=False, default=0)
    ueb: Mapped[Decimal] = mapped_column(Numeric(5, 3), nullable=False, default=0)
    uem: Mapped[Decimal] = mapped_column(Numeric(5, 3), nullable=False, default=0)
    crude_fiber_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=0)
    ndf_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=0)
    adf_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=0)
    starch_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=0)
    ca_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    p_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    fedna_ref_code: Mapped[Optional[str]] = mapped_column(String(30))
    fedna_enl_mcal: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    fedna_em_mcal: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    fedna_pb_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    fedna_pdia_g: Mapped[Decimal] = mapped_column(Numeric(7, 2), nullable=False, default=0)
    verification_status: Mapped[str] = mapped_column(verification_enum, nullable=False, default="pending")
    verified_by: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    source_note: Mapped[Optional[str]] = mapped_column(Text)
    default_max_pct_dm: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    default_max_as_fed_kg: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3))
    reference_price_dzd_kg: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False, default=0)


class TenantIngredientPrice(Base):
    __tablename__ = "tenant_ingredient_prices"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    ingredient_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("ingredients.id", ondelete="CASCADE"), nullable=False)
    price_per_kg_as_fed: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    effective_from: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)
    updated_by: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AnimalGroup(Base):
    __tablename__ = "animal_groups"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    farm_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("farms.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    species: Mapped[str] = mapped_column(species_enum, nullable=False)
    head_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    live_weight_kg: Mapped[Decimal] = mapped_column(Numeric(6, 1), nullable=False)
    parity_multiparous: Mapped[bool] = mapped_column(Boolean, default=True)
    milk_yield_l: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=0)
    fat_g_l: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=38)
    protein_g_l: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=32)
    lactation_stage: Mapped[str] = mapped_column(lactation_enum, default="mid")
    target_adg_g: Mapped[Decimal] = mapped_column(Numeric(6, 1), default=0)
    activity_factor: Mapped[Decimal] = mapped_column(Numeric(4, 2), default=1.10)
    computed_requirements: Mapped[Optional[dict]] = mapped_column(JSONB)


class Ration(Base):
    __tablename__ = "rations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    animal_group_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("animal_groups.id", ondelete="CASCADE"), nullable=False)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1)
    mode: Mapped[str] = mapped_column(ration_mode_enum, nullable=False)
    status: Mapped[str] = mapped_column(ration_status_enum, default="draft")
    solver_status: Mapped[Optional[str]] = mapped_column(String(40))
    total_as_fed_kg: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 3))
    total_dm_kg: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 3))
    cost_per_head_day: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    cost_per_liter_milk: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    currency_snapshot: Mapped[str] = mapped_column(String(3), nullable=False, default="DZD", server_default="DZD")
    requirements_snapshot: Mapped[dict] = mapped_column(JSONB, nullable=False)
    nutritional_summary: Mapped[Optional[dict]] = mapped_column(JSONB)
    alerts: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    items: Mapped[list[RationItem]] = relationship(back_populates="ration", cascade="all, delete-orphan")


class RationItem(Base):
    __tablename__ = "ration_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    ration_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("rations.id", ondelete="CASCADE"), nullable=False)
    ingredient_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("ingredients.id", ondelete="RESTRICT"), nullable=False)
    is_locked: Mapped[bool] = mapped_column(Boolean, default=False)
    min_value: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 3))
    max_value: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 3))
    constraint_unit: Mapped[str] = mapped_column(constraint_unit_enum, default="kg_as_fed")
    qty_as_fed_kg: Mapped[Decimal] = mapped_column(Numeric(8, 3), default=0)
    qty_dm_kg: Mapped[Decimal] = mapped_column(Numeric(8, 3), default=0)
    pct_dm: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0)
    unit_price_snapshot: Mapped[Decimal] = mapped_column(Numeric(12, 4), default=0)

    ration: Mapped[Ration] = relationship(back_populates="items")


class LicenseKey(Base):
    __tablename__ = "license_keys"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    plan: Mapped[str] = mapped_column(plan_enum, nullable=False, default="pro")
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    redeemed_by_tenant_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("tenants.id", ondelete="SET NULL"))
    redeemed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    note: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PaymentTransaction(Base):
    __tablename__ = "payment_transactions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("tenants.id", ondelete="SET NULL"))
    user_email: Mapped[Optional[str]] = mapped_column(String(255))
    provider: Mapped[str] = mapped_column(String(30), nullable=False)
    external_id: Mapped[Optional[str]] = mapped_column(String(150), unique=True)
    plan_id: Mapped[str] = mapped_column(String(20), nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    country_code: Mapped[Optional[str]] = mapped_column(String(2))
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending", server_default="pending")
    raw_payload: Mapped[Optional[dict]] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class SavedRationSnapshot(Base):
    __tablename__ = "saved_ration_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    user_email: Mapped[Optional[str]] = mapped_column(String(255))
    user_name: Mapped[Optional[str]] = mapped_column(String(255))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    farm_name: Mapped[Optional[str]] = mapped_column(String(255))
    standard: Mapped[str] = mapped_column(String(16), nullable=False, default="INRA")
    mode: Mapped[str] = mapped_column(String(24), nullable=False, default="manual")
    head_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    cost_per_head_day: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    cost_per_liter_milk: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    iofc_per_head_day: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    total_dm_kg: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False, default=0)
    total_as_fed_kg: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False, default=0)
    profile_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    quantities_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    prices_json: Mapped[Optional[dict]] = mapped_column(JSONB)
    requirements_json: Mapped[Optional[dict]] = mapped_column(JSONB)
    evaluation_json: Mapped[Optional[dict]] = mapped_column(JSONB)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6))
    location_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class GlobalCustomIngredient(Base):
    __tablename__ = "global_custom_ingredients"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(30), nullable=False, default="concentrate")
    dm_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=88)
    ufl: Mapped[Decimal] = mapped_column(Numeric(7, 3), nullable=False, default=0)
    ufv: Mapped[Decimal] = mapped_column(Numeric(7, 3), nullable=False, default=0)
    pdin_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    pdie_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    uel: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    ueb: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    uem: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False, default=0)
    crude_fiber_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    ndf_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    adf_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    starch_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    fedna_enl_mcal: Mapped[Decimal] = mapped_column(Numeric(7, 3), nullable=False, default=0)
    fedna_em_mcal: Mapped[Decimal] = mapped_column(Numeric(7, 3), nullable=False, default=0)
    fedna_pb_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    fedna_pdia_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    ca_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    p_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    ee_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    sugars_pct: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False, default=0)
    na_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    k_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    cl_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    s_g: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=0)
    price_dzd_kg: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False, default=0)
    verification_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    verified_at: Mapped[Optional[str]] = mapped_column(String(40))
    source_note: Mapped[Optional[str]] = mapped_column(Text)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
