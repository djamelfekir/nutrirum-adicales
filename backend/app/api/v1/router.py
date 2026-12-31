from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    animal_groups,
    auth,
    compute,
    farms,
    ingredients,
    payments,
    ration_snapshots,
    rations,
    reports,
    subscriptions,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(subscriptions.router)
api_router.include_router(payments.router)
api_router.include_router(compute.router)
api_router.include_router(ration_snapshots.router)
api_router.include_router(farms.router)
api_router.include_router(animal_groups.router)
api_router.include_router(ingredients.router)
api_router.include_router(rations.router)
api_router.include_router(reports.router)
