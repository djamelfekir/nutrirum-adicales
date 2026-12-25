from __future__ import annotations

import logging
import smtplib
from datetime import datetime
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


def build_activation_email(
    *,
    to_email: str,
    contact_name: str,
    company_name: str,
    plan: str,
    duration_days: int,
    expires_at: datetime,
    is_trial: bool = False,
) -> tuple[str, str, str]:
    """Construit le sujet, le texte brut et le HTML de l'email de confirmation."""
    exp_str = expires_at.strftime("%d/%m/%Y")
    if is_trial:
        period_label = f"Période d'essai PRO ({duration_days} jours)"
        subject = f"NutriRum by ADICALES — Votre essai gratuit PRO ({duration_days} jours) est activé"
        intro = (
            f"Votre <strong>période d'essai PRO gratuite de {duration_days} jours</strong> "
            f"sur <strong>NutriRum by ADICALES</strong> est désormais active."
        )
    else:
        period_label = f"Abonnement {plan.upper()} ({duration_days} jours)"
        subject = f"NutriRum by ADICALES — Votre abonnement {plan.upper()} est activé"
        intro = (
            f"Votre <strong>abonnement {plan.upper()} ({duration_days} jours)</strong> "
            f"sur <strong>NutriRum by ADICALES</strong> est désormais actif."
        )

    text_body = (
        f"Bonjour {contact_name},\n\n"
        f"{'Votre période d essai PRO de ' + str(duration_days) + ' jours' if is_trial else 'Votre abonnement ' + plan.upper() + ' (' + str(duration_days) + ' jours)'} "
        f"pour {company_name} est activé.\n"
        f"Date d'expiration : {exp_str}\n\n"
        f"Fonctionnalités débloquées :\n"
        f"- Catalogue complet des matières premières + aliments personnalisés\n"
        f"- Normes INRA (France) et FEDNA (Espagne)\n"
        f"- Toutes espèces et lots illimités\n"
        f"- Accès Admin (vérification des nutriments)\n"
        f"- Fiches PDF propres sans filigrane TEST\n\n"
        f"Accéder à l'application : {settings.APP_PUBLIC_URL}\n\n"
        f"Sarl Adicales Algerie — www.adicales.com"
    )

    html_body = f"""
    <!DOCTYPE html>
    <html lang="fr">
    <body style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5; background:#f8fafc; padding: 20px;">
      <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="color: #15803d; margin-top: 0;">NutriRum by ADICALES</h2>
        <p>Bonjour <strong>{contact_name}</strong>,</p>
        <p>{intro}</p>
        <div style="background:#f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 12px 16px; margin: 16px 0;">
          <div><strong>Organisation :</strong> {company_name}</div>
          <div><strong>Formule activée :</strong> {period_label}</div>
          <div><strong>Valable jusqu'au :</strong> {exp_str}</div>
        </div>
        <ul style="padding-left: 18px; color: #334155;">
          <li>Catalogue complet des matières premières &amp; aliments personnalisés</li>
          <li>Normes <strong>INRA (France)</strong> &amp; <strong>FEDNA (Espagne)</strong></li>
          <li>Toutes espèces &amp; taille de lot illimitée</li>
          <li>Espace Admin de vérification des nutriments</li>
          <li>Export PDF client sans filigrane TEST</li>
        </ul>
        <p style="margin-top: 20px;">
          <a href="{settings.APP_PUBLIC_URL}" style="display:inline-block; background:#15803d; color:#fff; text-decoration:none; padding:10px 18px; border-radius:8px; font-weight:bold;">
            Ouvrir NutriRum by ADICALES
          </a>
        </p>
        <hr style="border:0; border-top:1px solid #e2e8f0; margin:20px 0;" />
        <p style="font-size:12px; color:#64748b; margin:0;">
          Sarl Adicales Algerie — www.adicales.com (Devise : DZD)
        </p>
      </div>
    </body>
    </html>
    """
    return subject, text_body, html_body


def send_activation_email(
    *,
    to_email: str,
    contact_name: str,
    company_name: str,
    plan: str,
    duration_days: int,
    expires_at: datetime,
    is_trial: bool = False,
) -> bool:
    """Envoie l'email via SMTP si configuré dans .env (sans bloquer l'API en cas d'absence)."""
    subject, text_body, html_body = build_activation_email(
        to_email=to_email,
        contact_name=contact_name,
        company_name=company_name,
        plan=plan,
        duration_days=duration_days,
        expires_at=expires_at,
        is_trial=is_trial,
    )

    if not settings.SMTP_HOST or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(
            "SMTP non configuré — email non envoyé à %s (Sujet: %s)",
            to_email,
            subject,
        )
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        logger.info("Email de confirmation envoyé à %s (%s)", to_email, subject)
        return True
    except Exception as exc:
        logger.error("Échec d'envoi SMTP à %s : %s", to_email, exc)
        return False


def send_expiry_reminder_email(
    *,
    to_email: str,
    contact_name: str,
    company_name: str,
    days_left: int,
    expires_at: datetime,
) -> bool:
    """Envoie un rappel automatique J-7 / J-2 avant expiration d'essai ou d'abonnement."""
    exp_str = expires_at.strftime("%d/%m/%Y")
    subject = f"NutriRum by ADICALES — Votre accès expire dans {days_left} jour{'s' if days_left > 1 else ''}"
    text_body = (
        f"Bonjour {contact_name},\n\n"
        f"Votre accès PRO pour {company_name} arrive à échéance le {exp_str} "
        f"(dans {days_left} jour{'s' if days_left > 1 else ''}).\n"
        f"Pour renouveler sans interruption, contactez Sarl Adicales Algerie : www.adicales.com\n\n"
        f"Accéder à l'application : {settings.APP_PUBLIC_URL}\n"
    )
    html_body = f"""
    <!DOCTYPE html>
    <html lang="fr">
    <body style="font-family: Arial, sans-serif; color:#0f172a; background:#f8fafc; padding:20px;">
      <div style="max-width:560px; margin:0 auto; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:24px;">
        <h2 style="color:#15803d; margin-top:0;">NutriRum by ADICALES</h2>
        <p>Bonjour <strong>{contact_name}</strong>,</p>
        <p>Votre accès <strong>PRO</strong> pour <strong>{company_name}</strong> expire le <strong>{exp_str}</strong> (dans <strong>{days_left} jour{'s' if days_left > 1 else ''}</strong>).</p>
        <p>Renouvelez dès maintenant pour conserver tous les ingrédients, les normes INRA/FEDNA, l'espace Admin et les PDF sans filigrane.</p>
        <p><a href="{settings.APP_PUBLIC_URL}" style="display:inline-block; background:#15803d; color:#fff; text-decoration:none; padding:10px 18px; border-radius:8px; font-weight:bold;">Ouvrir NutriRum</a></p>
        <p style="font-size:12px; color:#64748b;">Sarl Adicales Algerie — www.adicales.com</p>
      </div>
    </body>
    </html>
    """
    if not settings.SMTP_HOST or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("SMTP non configuré — rappel J-%s non envoyé à %s", days_left, to_email)
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.error("Échec rappel SMTP à %s : %s", to_email, exc)
        return False
