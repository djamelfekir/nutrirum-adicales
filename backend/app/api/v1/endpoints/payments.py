"""
Module de paiement NutriRum by ADICALES (détection STRICTEMENT par adresse IP) :
  - IP algérienne (`DZ`)     : Dinar (DZD) — versement CCP / BaridiMob avec reçu par email
  - IP hors Algérie (`!=DZ`) : Euro (EUR)  — PayPal Orders v2 (compte PayPal ou carte)

Aucune détection par la langue n'est utilisée pour la devise.
Les prix sont STRICTEMENT définis côté serveur.
"""
from __future__ import annotations

import base64
import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal, Optional
from uuid import UUID

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, get_db
from app.db.models import PaymentTransaction, Tenant, User
from app.services.email_service import send_activation_email
from app.services.geoip import detect_country

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["Payments (CCP/BaridiMob & PayPal)"])

# Tarifs officiels serveur (source unique de vérité)
SERVER_PLANS: dict[str, dict[str, int]] = {
    "3m": {"duration_days": 90, "DZD": 8000, "EUR": 50},
    "6m": {"duration_days": 180, "DZD": 15000, "EUR": 90},
    "12m": {"duration_days": 365, "DZD": 25000, "EUR": 150},
}

PlanId = Literal["3m", "6m", "12m"]


def _paypal_base_url() -> str:
    mode = settings.PAYPAL_MODE.strip().lower()
    if mode == "live":
        return "https://api-m.paypal.com"
    return "https://api-m.sandbox.paypal.com"


_ES_COUNTRIES = {
    "ES", "MX", "AR", "CO", "CL", "PE", "EC", "VE", "UY", "PY", "BO",
    "CR", "PA", "GT", "HN", "SV", "NI", "DO", "CU", "PR", "GQ", "AD",
}
_FR_COUNTRIES = {
    "FR", "BE", "CH", "LU", "MC", "DZ", "MA", "TN", "MR",
    "SN", "CI", "CM", "ML", "BF", "NE", "TD", "GN", "BJ", "TG",
    "GA", "CG", "CD", "MG", "DJ", "KM", "BI", "CF", "HT",
    "RE", "GP", "MQ", "GF", "NC", "PF",
}
_AR_COUNTRIES = {
    "EG", "SA", "AE", "QA", "KW", "OM", "BH", "JO", "LB", "IQ", "SY", "YE", "LY", "SD", "PS",
}


def _suggest_locale(country_code: Optional[str]) -> str:
    """Langue d'interface par défaut selon l'IP (la devise reste strictement indépendante)."""
    if not country_code:
        return "fr"
    if country_code in _ES_COUNTRIES:
        return "es"
    if country_code in _FR_COUNTRIES:
        return "fr"
    if country_code in _AR_COUNTRIES:
        return "ar"
    return "en"


def _resolve_currency_and_provider(country_code: Optional[str]) -> tuple[str, str]:
    """
    Règle stricte basée UNIQUEMENT sur l'adresse IP :
      - `DZ` (Algérie) -> DZD + versement CCP / BaridiMob (reçu par email)
      - Hors Algérie   -> EUR + PayPal
    """
    if country_code == "DZ":
        return "DZD", "ccp_baridimob"
    return "EUR", "paypal"


def _fulfill_paid_transaction(
    db: Session,
    background_tasks: BackgroundTasks,
    tx: PaymentTransaction,
    raw_payload: dict,
) -> tuple[bool, Optional[datetime]]:
    """Active/prolonge de façon idempotente le compte PRO et envoie l'email SMTP."""
    if tx.status == "paid":
        tenant = db.get(Tenant, tx.tenant_id) if tx.tenant_id else None
        return False, (tenant.plan_expires_at if tenant else None)

    now = datetime.now(timezone.utc)
    tx.status = "paid"
    tx.paid_at = now
    tx.raw_payload = raw_payload

    if not tx.tenant_id:
        db.commit()
        return True, None

    tenant = db.get(Tenant, tx.tenant_id)
    if not tenant:
        db.commit()
        return False, None

    is_active_pro = (
        tenant.plan in ("pro", "enterprise")
        and tenant.plan_expires_at is not None
        and tenant.plan_expires_at > now
    )
    base = tenant.plan_expires_at if is_active_pro else now
    if not is_active_pro or not tenant.plan_started_at:
        tenant.plan_started_at = now
    tenant.plan = "pro"
    tenant.plan_expires_at = base + timedelta(days=int(tx.duration_days))
    tenant.currency = tx.currency

    recipient = db.scalar(
        select(User).where(User.tenant_id == tenant.id).order_by(User.created_at.asc())
    )
    if recipient:
        background_tasks.add_task(
            send_activation_email,
            to_email=recipient.email,
            contact_name=recipient.full_name,
            company_name=tenant.name,
            plan="pro",
            duration_days=int(tx.duration_days),
            expires_at=tenant.plan_expires_at,
            is_trial=False,
        )

    db.commit()
    return True, tenant.plan_expires_at


async def _get_paypal_access_token() -> str:
    cid = settings.PAYPAL_CLIENT_ID.strip()
    csecret = settings.PAYPAL_CLIENT_SECRET.strip()
    if not cid or not csecret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PayPal non configuré (PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET manquants).",
        )
    basic = base64.b64encode(f"{cid}:{csecret}".encode("utf-8")).decode("ascii")
    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(
            f"{_paypal_base_url()}/v1/oauth2/token",
            headers={
                "Authorization": f"Basic {basic}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={"grant_type": "client_credentials"},
        )
        if res.status_code != 200:
            logger.error("Échec auth PayPal (%s) : %s", res.status_code, res.text)
            raise HTTPException(status_code=502, detail="Impossible de contacter PayPal.")
        return res.json()["access_token"]


class CheckoutRequest(BaseModel):
    plan_id: PlanId = Field(..., description="3m | 6m | 12m")


class PayPalCaptureRequest(BaseModel):
    order_id: str = Field(..., min_length=5, max_length=120)


@router.get("/status")
def payments_status():
    paypal_ok = bool(settings.PAYPAL_CLIENT_ID.strip() and settings.PAYPAL_CLIENT_SECRET.strip())
    return {
        "algeria": {
            "method": "ccp_baridimob_email_receipt",
            "currency": "DZD",
        },
        "paypal": {
            "configured": paypal_ok,
            "mode": settings.PAYPAL_MODE.strip().lower(),
            "currency": "EUR",
        },
    }


@router.get("/context")
async def payments_context(request: Request):
    """Détecte le pays UNIQUEMENT via l'adresse IP et renvoie la devise et les tarifs officiels."""
    country_code, source, _ = await detect_country(request)
    currency, provider = _resolve_currency_and_provider(country_code)

    plans = [
        {
            "id": pid,
            "duration_days": spec["duration_days"],
            "price": spec[currency],
            "currency": currency,
        }
        for pid, spec in SERVER_PLANS.items()
    ]

    paypal_configured = bool(settings.PAYPAL_CLIENT_ID.strip() and settings.PAYPAL_CLIENT_SECRET.strip())

    return {
        "country_code": country_code,
        "detection_source": source,
        "suggested_locale": _suggest_locale(country_code),
        "currency": currency,
        "provider": provider,
        "plans": plans,
        "paypal_configured": paypal_configured,
        "paypal_mode": settings.PAYPAL_MODE.strip().lower(),
        "paypal_client_id": settings.PAYPAL_CLIENT_ID.strip() if paypal_configured else "",
    }


@router.post("/paypal/create-order")
async def create_paypal_order(
    payload: CheckoutRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Crée une commande PayPal Orders v2 en EUR (prix imposé côté serveur)."""
    token = await _get_paypal_access_token()
    spec = SERVER_PLANS[payload.plan_id]
    amount_eur = int(spec["EUR"])
    country_code, _, _ = await detect_country(request)

    tx = PaymentTransaction(
        tenant_id=current_user.tenant_id,
        user_email=current_user.email,
        provider="paypal",
        plan_id=payload.plan_id,
        duration_days=int(spec["duration_days"]),
        amount=Decimal(amount_eur),
        currency="EUR",
        country_code=country_code,
        status="pending",
    )
    db.add(tx)
    db.flush()

    order_body = {
        "intent": "CAPTURE",
        "purchase_units": [
            {
                "reference_id": str(tx.id),
                "custom_id": f"{current_user.tenant_id}:{tx.id}",
                "description": f"NutriRum by ADICALES PRO ({payload.plan_id})",
                "amount": {
                    "currency_code": "EUR",
                    "value": f"{amount_eur:.2f}",
                },
            }
        ],
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(
            f"{_paypal_base_url()}/v2/checkout/orders",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json=order_body,
        )
        if res.status_code not in (200, 201):
            db.rollback()
            logger.error("Erreur création commande PayPal (%s) : %s", res.status_code, res.text)
            raise HTTPException(status_code=502, detail="Impossible de créer la commande PayPal.")
        data = res.json()

    tx.external_id = str(data.get("id", "")) or None
    tx.raw_payload = data
    db.commit()

    return {
        "order_id": tx.external_id,
        "transaction_id": str(tx.id),
        "amount": amount_eur,
        "currency": "EUR",
    }


@router.post("/paypal/capture-order")
async def capture_paypal_order(
    payload: PayPalCaptureRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Capture et valide une commande PayPal EUR approuvée par l'utilisateur."""
    tx = db.scalar(
        select(PaymentTransaction).where(
            PaymentTransaction.external_id == payload.order_id,
            PaymentTransaction.provider == "paypal",
        )
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction PayPal introuvable.")
    if tx.tenant_id != current_user.tenant_id:
        raise HTTPException(status_code=403, detail="Transaction non autorisée.")

    if tx.status == "paid":
        tenant = db.get(Tenant, current_user.tenant_id)
        return {
            "status": "paid",
            "already_paid": True,
            "expires_at": tenant.plan_expires_at if tenant else None,
        }

    token = await _get_paypal_access_token()
    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(
            f"{_paypal_base_url()}/v2/checkout/orders/{payload.order_id}/capture",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
        )
        if res.status_code not in (200, 201):
            logger.error("Erreur capture PayPal (%s) : %s", res.status_code, res.text)
            raise HTTPException(status_code=502, detail="Échec de la capture du paiement PayPal.")
        data = res.json()

    if data.get("status") != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail=f"Paiement PayPal non finalisé (statut : {data.get('status')}).",
        )

    try:
        capture = data["purchase_units"][0]["payments"]["captures"][0]
        paid_val = Decimal(str(capture["amount"]["value"]))
        paid_curr = str(capture["amount"]["currency_code"]).upper()
        if paid_curr != "EUR" or paid_val < tx.amount:
            raise HTTPException(status_code=400, detail="Montant ou devise PayPal incohérent.")
    except (KeyError, IndexError, ValueError) as exc:
        logger.warning("Impossible de vérifier le détail capture PayPal : %s", exc)

    activated, expires_at = _fulfill_paid_transaction(db, background_tasks, tx, data)
    return {
        "status": "paid",
        "activated": activated,
        "expires_at": expires_at,
    }


@router.post("/webhooks/paypal")
async def paypal_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Webhook PayPal sécurisé (double garantie si le navigateur se ferme avant la capture)."""
    body = await request.json()
    webhook_id = settings.PAYPAL_WEBHOOK_ID.strip()

    if webhook_id:
        token = await _get_paypal_access_token()
        verify_payload = {
            "auth_algo": request.headers.get("paypal-auth-algo", ""),
            "cert_url": request.headers.get("paypal-cert-url", ""),
            "transmission_id": request.headers.get("paypal-transmission-id", ""),
            "transmission_sig": request.headers.get("paypal-transmission-sig", ""),
            "transmission_time": request.headers.get("paypal-transmission-time", ""),
            "webhook_id": webhook_id,
            "webhook_event": body,
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.post(
                f"{_paypal_base_url()}/v1/notifications/verify-webhook-signature",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                json=verify_payload,
            )
            if res.status_code != 200 or res.json().get("verification_status") != "SUCCESS":
                raise HTTPException(status_code=403, detail="Signature webhook PayPal invalide.")
    elif settings.PAYPAL_MODE.strip().lower() == "live":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="PAYPAL_WEBHOOK_ID requis en mode live.",
        )

    event_type = body.get("event_type")
    if event_type != "PAYMENT.CAPTURE.COMPLETED":
        return {"ignored": True, "event_type": event_type}

    resource = body.get("resource") or {}
    order_id = (
        (resource.get("supplementary_data") or {})
        .get("related_ids", {})
        .get("order_id")
    )
    custom_id = str(resource.get("custom_id", ""))

    tx: Optional[PaymentTransaction] = None
    if order_id:
        tx = db.scalar(
            select(PaymentTransaction).where(
                PaymentTransaction.external_id == str(order_id),
                PaymentTransaction.provider == "paypal",
            )
        )
    if not tx and ":" in custom_id:
        try:
            tx_uuid = UUID(custom_id.split(":", 1)[1])
            tx = db.get(PaymentTransaction, tx_uuid)
        except ValueError:
            tx = None

    if not tx:
        return {"ignored": True, "reason": "transaction_not_found"}

    activated, expires_at = _fulfill_paid_transaction(db, background_tasks, tx, body)
    return {"activated": activated, "expires_at": expires_at}
