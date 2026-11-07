"""
API-роутер программ — CRUD тренировочных программ.
"""

from fastapi import APIRouter

from app.api.deps import CurrentUser, DBSession
from app.schemas.program import (
    ProgramCreate,
    ProgramDetailResponse,
    ProgramResponse,
    ProgramUpdate,
)
from app.services import program_service

router = APIRouter(prefix="/programs", tags=["Программы"])


@router.post("", response_model=ProgramDetailResponse, status_code=201)
async def create_program(
    data: ProgramCreate,
    db: DBSession,
    user: CurrentUser,
) -> ProgramDetailResponse:
    """Создать тренировочную программу."""
    return await program_service.create_program(db, data, user.id)


@router.get("", response_model=list[ProgramDetailResponse])
async def list_programs(
    db: DBSession,
    user: CurrentUser,
) -> list[ProgramDetailResponse]:
    """Получить список программ текущего пользователя."""
    return await program_service.list_programs(db, user.id)


@router.get("/{program_id}", response_model=ProgramDetailResponse)
async def get_program(
    program_id: str,
    db: DBSession,
    user: CurrentUser,
) -> ProgramDetailResponse:
    """Получить детали программы с тренировками и упражнениями."""
    return await program_service.get_program_detail(db, program_id, user.id)


@router.put("/{program_id}", response_model=ProgramDetailResponse)
async def update_program(
    program_id: str,
    data: ProgramUpdate,
    db: DBSession,
    user: CurrentUser,
) -> ProgramDetailResponse:
    """Обновить данные программы."""
    return await program_service.update_program(db, program_id, user.id, data)


@router.delete("/{program_id}", status_code=204)
async def delete_program(
    program_id: str,
    db: DBSession,
    user: CurrentUser,
) -> None:
    """Удалить программу."""
    await program_service.delete_program(db, program_id, user.id)
