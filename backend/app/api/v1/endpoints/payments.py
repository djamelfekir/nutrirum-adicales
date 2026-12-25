"""
Squelette d'intégration paiement algérien (Chargily Pay v2 — CIB / Edahabia).
Prêt à activer dès que CHARGILY_SECRET_KEY est renseigné dans .env.prod.
"""
from __future__ import annotations

import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.db.models import Tenant

router = APIRouter(prefix="/payments", tags=["Payments (Chargily Pay)"])


@router.get("/status")
def payments_status():
    configured = bool(os.getenv("CHARGILY_SECRET_KEY", "").strip())
    return {
        "provider": "chargily_pay_v2",
        "configured": configured,
        "methods": ["CIB", "EDAHABIA"],
    }


@router.post("/webhooks/chargily")
async def chargily_webhook(
    request: Request,
    signature: str | None = Header(default=None, alias="signature"),
    db: Session = Depends(get_db),
):
    secret = os.getenv("CHARGILY_SECRET_KEY", "").strip()
    if not secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chargily Pay non configuré (CHARGILY_SECRET_KEY manquant).",
        )

    raw_body = await request.body()
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    if not signature or not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=403, detail="Signature webhook invalide")

    payload = await request.json()
    if payload.get("type") != "checkout.paid":
        return {"ignored": True}

    metadata = (payload.get("data") or {}).get("metadata") or {}
    tenant_id_str = metadata.get("tenant_id")
    duration_days = int(metadata.get("duration_days", 365))
    if not tenant_id_str:
        raise HTTPException(status_code=400, detail="tenant_id manquant dans metadata")

    tenant = db.get(Tenant, UUID(tenant_id_str))
    if not tenant:
        raise HTTPException(status_code=404, detail="Client introuvable")

    now = datetime.now(timezone.utc)
    base = tenant.plan_expires_at if (tenant.plan_expires_at and tenant.plan_expires_at > now) else now
    tenant.plan = "pro"
    tenant.plan_expires_at = base + timedelta(days=duration_days)
    db.commit()
    return {"activated": True, "tenant_id": str(tenant.id), "expires_at": tenant.plan_expires_at}
