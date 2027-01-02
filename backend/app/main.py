from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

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


@app.exception_handler(Exception)
async def _unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": f"Erreur interne serveur : {type(exc).__name__}: {exc}"})


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok", "currency": settings.DEFAULT_CURRENCY}


app.include_router(api_router, prefix="/api/v1")
