from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse, Response
from sqlalchemy.orm import Session

from app.core.deps import get_tenant_db
from app.db.models import AnimalGroup, Farm, Ration, Tenant
from app.services.pdf.generator import render_ration_html, render_ration_pdf

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/rations/{ration_id}/pdf")
def export_ration_pdf(
    ration_id: UUID,
    format: str = Query("pdf", pattern="^(pdf|html)$"),
    db: Session = Depends(get_tenant_db),
):
    """Exporte la fiche de ration terrain en PDF (WeasyPrint) ou en aperçu HTML imprimable."""
    ration = db.get(Ration, ration_id)
    if not ration:
        raise HTTPException(status_code=404, detail="Ration introuvable")

    group = db.get(AnimalGroup, ration.animal_group_id)
    tenant = db.get(Tenant, ration.tenant_id)
    farm = db.get(Farm, group.farm_id) if group and group.farm_id else None

    is_trial = tenant is None or tenant.plan == "free"
    html = render_ration_html(
        tenant_name=tenant.name if tenant else "NutriRum by ADICALES",
        ration_name=ration.name,
        farm_name=farm.name if farm else None,
        group_name=group.name if group else "Lot",
        head_count=group.head_count if group else 1,
        summary=ration.nutritional_summary or {},
        alerts=ration.alerts or [],
        standard=ration.standard_used if hasattr(ration, "standard_used") else "INRA",
        is_trial=is_trial,
    )

    if format == "html":
        return HTMLResponse(content=html)

    pdf_bytes = render_ration_pdf(html)
    filename = f"fiche_ration_{ration.name.lower().replace(' ', '_')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
