"""
API-роутер аналитики — тренды e1RM, hard-подходы, утомляемость.
"""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DBSession
from app.schemas.analytics import (
    E1RMTrendResponse,
    FatigueStatusResponse,
    HardSetsWeeklyResponse,
)
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Аналитика"])


@router.get("/e1rm-trend", response_model=E1RMTrendResponse)
async def e1rm_trend(
    db: DBSession,
    user: CurrentUser,
    exercise_id: str = Query(..., description="ID упражнения"),
    period: str = Query("90d", description="Период (например, 90d)"),
) -> E1RMTrendResponse:
    """Получить тренд e1RM для упражнения за период."""
    return await analytics_service.get_e1rm_trend(db, user.id, exercise_id, period)


@router.get("/hard-sets-weekly", response_model=HardSetsWeeklyResponse)
async def hard_sets_weekly(
    db: DBSession,
    user: CurrentUser,
) -> HardSetsWeeklyResponse:
    """Получить еженедельный отчёт по hard-подходам."""
    return await analytics_service.get_hard_sets_weekly(db, user.id)


@router.get("/fatigue-status", response_model=FatigueStatusResponse)
async def fatigue_status(
    db: DBSession,
    user: CurrentUser,
) -> FatigueStatusResponse:
    """Получить статус утомляемости и рекомендации по deload."""
    return await analytics_service.get_fatigue_status(db, user.id)
