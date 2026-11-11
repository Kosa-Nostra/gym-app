"""
API-роутер сессий — жизненный цикл тренировочной сессии и авторегуляция подходов.
"""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DBSession
from app.schemas.session import (
    CompleteSetResponse,
    CompleteSetSchema,
    SessionFinishRequest,
    SessionListResponse,
    SessionResponse,
    SessionStartRequest,
)
from app.services import session_service

router = APIRouter(prefix="/sessions", tags=["Сессии"])


@router.post("/start", response_model=SessionResponse, status_code=201)
async def start_session(
    data: SessionStartRequest,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Начать новую тренировочную сессию."""
    return await session_service.start_session(db, user.id, data.workout_id)


@router.get("", response_model=SessionListResponse)
async def list_sessions(
    db: DBSession,
    user: CurrentUser,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
) -> SessionListResponse:
    """Получить историю сессий пользователя."""
    return await session_service.list_sessions(db, user.id, skip, limit)


@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(
    session_id: str,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Получить детали сессии."""
    return await session_service.get_session(db, session_id, user.id)


@router.post(
    "/{session_id}/sets/{set_id}/complete",
    response_model=CompleteSetResponse,
)
async def complete_set(
    session_id: str,
    set_id: str,
    data: CompleteSetSchema,
    db: DBSession,
    user: CurrentUser,
) -> CompleteSetResponse:
    """Завершить подход — выполнить конвейер авторегуляции и получить рекомендации."""
    return await session_service.complete_set(db, session_id, set_id, user.id, data)


@router.post("/{session_id}/finish", response_model=SessionResponse)
async def finish_session(
    session_id: str,
    db: DBSession,
    user: CurrentUser,
    data: SessionFinishRequest | None = None,
) -> SessionResponse:
    """Завершить тренировочную сессию с фиксацией readiness_score и заметок."""
    readiness_score = data.readiness_score if data else None
    notes = data.notes if data else None
    return await session_service.finish_session(db, session_id, user.id, readiness_score, notes)
