"""
Сервис упражнений — CRUD для каталога упражнений.
"""

from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.exercise import Exercise, ExerciseCategory, TargetMuscleGroup
from app.schemas.exercise import ExerciseCreate, ExerciseListResponse, ExerciseResponse


async def get_exercises(
    db: AsyncSession,
    muscle_group: str | None = None,
    category: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> ExerciseListResponse:
    """
    Получить список упражнений с фильтрацией.

    Args:
        db: асинхронная сессия БД.
        muscle_group: фильтр по мышечной группе.
        category: фильтр по категории.
        skip: смещение для пагинации.
        limit: количество записей.

    Returns:
        Список упражнений с общим количеством.
    """
    stmt = select(Exercise)
    count_stmt = select(func.count(Exercise.id))

    if muscle_group:
        try:
            mg = TargetMuscleGroup(muscle_group)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Неизвестная мышечная группа: {muscle_group}",
            )
        stmt = stmt.where(Exercise.primary_muscle == mg)
        count_stmt = count_stmt.where(Exercise.primary_muscle == mg)

    if category:
        try:
            cat = ExerciseCategory(category)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Неизвестная категория: {category}",
            )
        stmt = stmt.where(Exercise.category == cat)
        count_stmt = count_stmt.where(Exercise.category == cat)

    stmt = stmt.order_by(Exercise.name).offset(skip).limit(limit)

    result = await db.execute(stmt)
    exercises = result.scalars().all()

    count_result = await db.execute(count_stmt)
    total = count_result.scalar() or 0

    return ExerciseListResponse(
        items=[ExerciseResponse.model_validate(e) for e in exercises],
        total=total,
    )


async def create_exercise(
    db: AsyncSession,
    data: ExerciseCreate,
    user_id: str,
) -> ExerciseResponse:
    """
    Создать пользовательское упражнение.

    Args:
        db: асинхронная сессия БД.
        data: данные нового упражнения.
        user_id: ID пользователя-создателя.

    Returns:
        Созданное упражнение.
    """
    # Валидация enum-значений
    try:
        cat = ExerciseCategory(data.category)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Неизвестная категория: {data.category}",
        )

    try:
        muscle = TargetMuscleGroup(data.primary_muscle)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Неизвестная мышечная группа: {data.primary_muscle}",
        )

    exercise = Exercise(
        name=data.name,
        category=cat,
        primary_muscle=muscle,
        description=data.description,
        is_compound=data.is_compound,
        is_custom=True,
        created_by_user_id=user_id,
    )
    db.add(exercise)
    await db.commit()
    await db.refresh(exercise)

    return ExerciseResponse.model_validate(exercise)
