"""
API-роутер упражнений — каталог, создание пользовательских.
"""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DBSession
from app.schemas.exercise import ExerciseCreate, ExerciseListResponse, ExerciseResponse
from app.services import exercise_service

router = APIRouter(prefix="/exercises", tags=["Упражнения"])


@router.get("", response_model=ExerciseListResponse)
async def list_exercises(
    db: DBSession,
    muscle_group: str | None = Query(None, description="Фильтр по мышечной группе"),
    category: str | None = Query(None, description="Фильтр по категории"),
    skip: int = Query(0, ge=0),
    limit: int = Query(250, ge=1, le=500),
) -> ExerciseListResponse:
    """Получить список упражнений с фильтрацией."""
    return await exercise_service.get_exercises(db, muscle_group, category, skip, limit)


@router.post("", response_model=ExerciseResponse, status_code=201)
async def create_exercise(
    data: ExerciseCreate,
    db: DBSession,
    user: CurrentUser,
) -> ExerciseResponse:
    """Создать пользовательское упражнение."""
    return await exercise_service.create_exercise(db, data, user.id)
