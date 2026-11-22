"""
API-роутер сессий — жизненный цикл тренировочной сессии и авторегуляция подходов.
"""

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DBSession
from app.schemas.session import (
    AddExerciseToSessionRequest,
    AddSetToExerciseRequest,
    CompleteSetResponse,
    CompleteSetSchema,
    SessionFinishRequest,
    SessionListResponse,
    SessionResponse,
    SessionStartRequest,
    SessionUpdateRequest,
    SwapExerciseInSessionRequest,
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


@router.post("/{session_id}/exercises", response_model=SessionResponse)
async def add_exercise_to_session(
    session_id: str,
    data: AddExerciseToSessionRequest,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Добавить упражнение в активную тренировочную сессию."""
    return await session_service.add_exercise_to_session(db, session_id, user.id, data)


@router.post("/{session_id}/exercises/{exercise_id}/add-set", response_model=SessionResponse)
async def add_set_to_exercise(
    session_id: str,
    exercise_id: str,
    data: AddSetToExerciseRequest,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Добавить подход к упражнению в активной сессии."""
    return await session_service.add_set_to_exercise(db, session_id, exercise_id, user.id, data)


@router.post("/{session_id}/exercises/{exercise_id}/swap", response_model=SessionResponse)
async def swap_exercise_in_session(
    session_id: str,
    exercise_id: str,
    data: SwapExerciseInSessionRequest,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Заменить упражнение в активной сессии."""
    return await session_service.swap_exercise_in_session(
        db, session_id, exercise_id, data.new_exercise_id, user.id
    )


@router.delete("/{session_id}/sets/{set_id}", response_model=SessionResponse)
async def delete_set_from_session(
    session_id: str,
    set_id: str,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Удалить подход из тренировочной сессии."""
    return await session_service.delete_set_from_session(db, session_id, set_id, user.id)


@router.delete("/{session_id}/exercises/{exercise_id}", response_model=SessionResponse)
async def delete_exercise_from_session(
    session_id: str,
    exercise_id: str,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Удалить упражнение со всеми его подходами из тренировочной сессии."""
    return await session_service.delete_exercise_from_session(db, session_id, exercise_id, user.id)


@router.delete("/{session_id}", status_code=204)
async def delete_session(
    session_id: str,
    db: DBSession,
    user: CurrentUser,
) -> None:
    """Удалить тренировочную сессию полностью без следов."""
    await session_service.delete_session(db, session_id, user.id)


@router.patch("/{session_id}", response_model=SessionResponse)
async def update_session(
    session_id: str,
    data: SessionUpdateRequest,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Редактировать параметры сессии (дату/время, заметки, readiness_score)."""
    return await session_service.update_session(db, session_id, user.id, data)


@router.post("/{session_id}/repeat", response_model=SessionResponse, status_code=201)
async def repeat_session(
    session_id: str,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """Создать новую активную тренировку на основе выбранной."""
    return await session_service.repeat_session(db, session_id, user.id)


@router.post("/{session_id}/reopen", response_model=SessionResponse)
async def reopen_session(
    session_id: str,
    db: DBSession,
    user: CurrentUser,
) -> SessionResponse:
    """
    Открыть заново завершённую сессию для редактирования подходов и упражнений
    в режиме активной тренировки.
    """
    return await session_service.reopen_session(db, session_id, user.id)



