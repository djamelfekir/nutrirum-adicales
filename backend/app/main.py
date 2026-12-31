from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.rate_limit import RateLimitMiddleware

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="API SaaS multi-tenant NutriRum by ADICALES — Formulation de rations ruminants (INRA / FEDNA / DZD).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware)


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok", "currency": settings.DEFAULT_CURRENCY}


app.include_router(api_router, prefix="/api/v1")
