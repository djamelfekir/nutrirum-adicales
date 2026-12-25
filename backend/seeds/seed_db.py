"""
Importe le catalogue global INRA/FEDNA (prix de référence DZD)
et crée optionnellement le compte Développeur (super_admin) depuis .env.
"""
from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select

from app.core.security import hash_password
from app.db.models import Ingredient, Tenant, User
from app.db.session import SessionLocal


def seed_global_catalog() -> None:
    catalog_path = Path(__file__).parent / "inra_catalog.json"
    items = json.loads(catalog_path.read_text(encoding="utf-8"))

    with SessionLocal() as db:
        inserted = 0
        for row in items:
            exists = db.scalar(
                select(Ingredient.id).where(
                    Ingredient.is_global.is_(True),
                    Ingredient.code == row["code"],
                )
            )
            if exists:
                continue

            db.add(
                Ingredient(
                    tenant_id=None,
                    is_global=True,
                    code=row["code"],
                    name=row["name"],
                    category=row["category"],
                    inra_ref_code=row.get("inra_ref_code"),
                    dm_pct=Decimal(str(row["dm_pct"])),
                    ufl=Decimal(str(row["ufl"])),
                    ufv=Decimal(str(row["ufv"])),
                    pdin_g=Decimal(str(row["pdin_g"])),
                    pdie_g=Decimal(str(row["pdie_g"])),
                    uel=Decimal(str(row["uel"])),
                    ueb=Decimal(str(row["ueb"])),
                    uem=Decimal(str(row["uem"])),
                    crude_fiber_pct=Decimal(str(row["crude_fiber_pct"])),
                    ndf_pct=Decimal(str(row["ndf_pct"])),
                    adf_pct=Decimal(str(row.get("adf_pct", 0))),
                    starch_pct=Decimal(str(row["starch_pct"])),
                    ca_g=Decimal(str(row["ca_g"])),
                    p_g=Decimal(str(row["p_g"])),
                    fedna_enl_mcal=Decimal(str(row.get("fedna_enl_mcal", 0))),
                    fedna_em_mcal=Decimal(str(row.get("fedna_em_mcal", 0))),
                    fedna_pb_g=Decimal(str(row.get("fedna_pb_g", 0))),
                    fedna_pdia_g=Decimal(str(row.get("fedna_pdia_g", 0))),
                    default_max_as_fed_kg=(
                        Decimal(str(row["default_max_as_fed_kg"]))
                        if row.get("default_max_as_fed_kg") is not None
                        else None
                    ),
                    reference_price_dzd_kg=Decimal(str(row.get("reference_price_dzd_kg", 0))),
                    verification_status="pending",
                )
            )
            inserted += 1

        db.commit()
        print(f"Catalogue global importé : {inserted} nouveaux ingrédients.")


def seed_super_admin() -> None:
    email = os.getenv("SUPER_ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("SUPER_ADMIN_PASSWORD", "").strip()
    full_name = os.getenv("SUPER_ADMIN_NAME", "Admin Adicales").strip()
    if not email or not password:
        print("SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD non définis : création super_admin ignorée.")
        return

    with SessionLocal() as db:
        existing = db.scalar(select(User).where(User.email == email))
        if existing:
            print(f"Compte super_admin déjà existant : {email}")
            return

        tenant = Tenant(
            name="Sarl Adicales Algerie",
            currency="DZD",
            default_standard="INRA",
            plan="enterprise",
            plan_expires_at=datetime.now(timezone.utc) + timedelta(days=3650),
            locale="fr-DZ",
        )
        db.add(tenant)
        db.flush()

        db.add(
            User(
                tenant_id=tenant.id,
                email=email,
                password_hash=hash_password(password),
                full_name=full_name,
                role="super_admin",
            )
        )
        db.commit()
        print(f"Compte super_admin créé avec succès : {email}")


if __name__ == "__main__":
    seed_global_catalog()
    seed_super_admin()
