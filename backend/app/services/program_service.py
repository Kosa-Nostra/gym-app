"""
Сервис тренировочных программ — CRUD.
"""

from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.exercise import Exercise
from app.models.program import PeriodizationType, Program
from app.models.workout import Workout
from app.models.workout_exercise import WorkoutExercise
from app.schemas.program import (
    ProgramCreate,
    ProgramDetailResponse,
    ProgramResponse,
    ProgramUpdate,
    WorkoutExerciseResponse,
    WorkoutResponse,
)


async def create_program(
    db: AsyncSession,
    data: ProgramCreate,
    user_id: str,
) -> ProgramDetailResponse:
    """Создать программу с тренировками и упражнениями."""
    try:
        period = PeriodizationType(data.periodization)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Неизвестный тип периодизации: {data.periodization}",
        )

    program = Program(
        id=str(uuid4()),
        user_id=user_id,
        title=data.title,
        description=data.description,
        periodization=period,
        microcycles_count=data.microcycles_count,
        meta_params=data.meta_params,
        is_active=True,
    )
    db.add(program)
    await db.flush()

    # Создание тренировочных дней с упражнениями
    for i, wo_data in enumerate(data.workouts, start=1):
        workout = Workout(
            id=str(uuid4()),
            program_id=program.id,
            title=wo_data.title,
            day_number=wo_data.day_number,
            order_index=wo_data.order_index or i,
        )
        db.add(workout)
        await db.flush()

        for j, ex_data in enumerate(wo_data.exercises, start=1):
            we = WorkoutExercise(
                id=str(uuid4()),
                workout_id=workout.id,
                exercise_id=ex_data.exercise_id,
                order_index=ex_data.order_index or j,
                target_sets_count=ex_data.target_sets_count,
                target_reps=ex_data.target_reps,
                target_intensity_pct=ex_data.target_intensity_pct,
                target_rpe=ex_data.target_rpe,
                rest_seconds=ex_data.rest_seconds,
            )
            db.add(we)

    await db.commit()
    return await get_program_detail(db, program.id, user_id)


async def list_programs(
    db: AsyncSession,
    user_id: str,
) -> list[ProgramDetailResponse]:
    """Получить список программ пользователя со всеми тренировками и упражнениями."""
    stmt = (
        select(Program)
        .where(Program.user_id == user_id)
        .order_by(Program.created_at.desc())
    )
    result = await db.execute(stmt)
    programs = result.scalars().all()
    items: list[ProgramDetailResponse] = []
    for p in programs:
        items.append(await get_program_detail(db, p.id, user_id))
    return items


async def get_program_detail(
    db: AsyncSession,
    program_id: str,
    user_id: str,
) -> ProgramDetailResponse:
    """Получить полную программу с днями и упражнениями."""
    stmt = (
        select(Program)
        .options(
            selectinload(Program.workouts)
            .selectinload(Workout.workout_exercises)
        )
        .where(Program.id == program_id, Program.user_id == user_id)
    )
    result = await db.execute(stmt)
    program = result.scalar_one_or_none()

    if not program:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Программа не найдена",
        )

    # Загружаем имена упражнений
    all_ex_ids = {
        we.exercise_id
        for w in program.workouts
        for we in w.workout_exercises
    }
    ex_names = {}
    if all_ex_ids:
        ex_res = await db.execute(select(Exercise).where(Exercise.id.in_(all_ex_ids)))
        for ex in ex_res.scalars().all():
            ex_names[ex.id] = ex.name

    workout_responses = []
    for w in sorted(program.workouts, key=lambda x: x.order_index):
        we_responses = []
        for we in sorted(w.workout_exercises, key=lambda x: x.order_index):
            we_responses.append(
                WorkoutExerciseResponse(
                    id=we.id,
                    workout_id=we.workout_id,
                    exercise_id=we.exercise_id,
                    exercise_name=ex_names.get(we.exercise_id, "Упражнение"),
                    order_index=we.order_index,
                    target_sets_count=we.target_sets_count,
                    target_reps=we.target_reps,
                    target_intensity_pct=float(we.target_intensity_pct) if we.target_intensity_pct is not None else None,
                    target_rpe=float(we.target_rpe),
                    rest_seconds=we.rest_seconds,
                )
            )
        workout_responses.append(
            WorkoutResponse(
                id=w.id,
                program_id=w.program_id,
                day_number=w.day_number,
                title=w.title,
                order_index=w.order_index,
                workout_exercises=we_responses,
            )
        )

    return ProgramDetailResponse(
        id=program.id,
        user_id=program.user_id,
        title=program.title,
        description=program.description,
        periodization=program.periodization.value,
        microcycles_count=program.microcycles_count,
        is_active=program.is_active,
        meta_params=program.meta_params,
        created_at=program.created_at,
        workouts=workout_responses,
    )


async def update_program(
    db: AsyncSession,
    program_id: str,
    user_id: str,
    data: ProgramUpdate,
) -> ProgramDetailResponse:
    """Обновить параметры программы."""
    stmt = select(Program).where(Program.id == program_id, Program.user_id == user_id)
    program = (await db.execute(stmt)).scalar_one_or_none()

    if not program:
        raise HTTPException(status_code=404, detail="Программа не найдена")

    if data.title is not None:
        program.title = data.title
    if data.description is not None:
        program.description = data.description
    if data.periodization is not None:
        program.periodization = PeriodizationType(data.periodization)
    if data.microcycles_count is not None:
        program.microcycles_count = data.microcycles_count
    if data.is_active is not None:
        program.is_active = data.is_active
    if data.meta_params is not None:
        program.meta_params = data.meta_params

    if data.workouts is not None:
        # Удалить старые тренировочные дни программы (каскадно удалятся и workout_exercises)
        await db.execute(delete(Workout).where(Workout.program_id == program.id))
        await db.flush()

        # Создать обновленные тренировочные дни с упражнениями
        for i, wo_data in enumerate(data.workouts, start=1):
            workout = Workout(
                id=str(uuid4()),
                program_id=program.id,
                title=wo_data.title,
                day_number=wo_data.day_number,
                order_index=wo_data.order_index or i,
            )
            db.add(workout)
            await db.flush()

            for j, ex_data in enumerate(wo_data.exercises, start=1):
                we = WorkoutExercise(
                    id=str(uuid4()),
                    workout_id=workout.id,
                    exercise_id=ex_data.exercise_id,
                    order_index=ex_data.order_index or j,
                    target_sets_count=ex_data.target_sets_count,
                    target_reps=ex_data.target_reps,
                    target_intensity_pct=ex_data.target_intensity_pct,
                    target_rpe=ex_data.target_rpe,
                    rest_seconds=ex_data.rest_seconds,
                )
                db.add(we)

    await db.commit()
    return await get_program_detail(db, program.id, user_id)


async def delete_program(
    db: AsyncSession,
    program_id: str,
    user_id: str,
) -> None:
    """Удалить программу."""
    stmt = select(Program).where(Program.id == program_id, Program.user_id == user_id)
    program = (await db.execute(stmt)).scalar_one_or_none()

    if not program:
        raise HTTPException(status_code=404, detail="Программа не найдена")

    await db.delete(program)
    await db.commit()
