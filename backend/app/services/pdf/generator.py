from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from jinja2 import Environment, FileSystemLoader, select_autoescape

_TEMPLATES_DIR = Path(__file__).parent / "templates"
_LOGO_PATH = Path(__file__).parent / "assets" / "adicales-logo.png"

_env = Environment(
    loader=FileSystemLoader(str(_TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)


def render_ration_html(
    *,
    tenant_name: str,
    ration_name: str,
    farm_name: Optional[str],
    group_name: str,
    head_count: int,
    summary: Dict[str, Any],
    alerts: List[Dict[str, Any]],
    standard: str = "INRA",
    is_trial: bool = False,
) -> str:
    template = _env.get_template("ration_sheet.html")
    logo_uri = _LOGO_PATH.resolve().as_uri() if _LOGO_PATH.exists() else ""
    return template.render(
        tenant_name=tenant_name,
        ration_name=ration_name,
        farm_name=farm_name,
        group_name=group_name,
        head_count=head_count,
        summary=summary,
        alerts=alerts,
        standard=standard,
        is_trial=is_trial,
        logo_uri=logo_uri,
        generated_at=datetime.now().strftime("%d/%m/%Y %H:%M"),
    )


def render_ration_pdf(html_content: str) -> bytes:
    """Convertit le HTML en PDF via WeasyPrint (installé dans l'image Docker backend)."""
    from weasyprint import HTML

    return HTML(string=html_content).write_pdf()
