"""
Сервис упражнений — CRUD для каталога упражнений.
"""

from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.exercise import Exercise, ExerciseCategory, TargetMuscleGroup
from app.models.session import WorkoutSession
from app.models.session_set import SessionSet
from app.models.workout import Workout
from app.schemas.exercise import (
    ExerciseCreate,
    ExerciseHistoryResponse,
    ExerciseHistorySession,
    ExerciseHistorySet,
    ExerciseListResponse,
    ExerciseResponse,
    ExerciseStatsItem,
)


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


async def get_user_exercise_stats(
    db: AsyncSession,
    user_id: str,
) -> dict[str, ExerciseStatsItem]:
    """Получить статистику выполнения упражнений текущим пользователем."""
    stmt = (
        select(
            SessionSet.exercise_id,
            func.count(func.distinct(WorkoutSession.id)).label("sessions_count"),
            func.count(SessionSet.id).label("sets_count"),
            func.max(SessionSet.fact_weight).label("max_weight"),
            func.max(SessionSet.computed_e1rm).label("best_e1rm"),
            func.max(SessionSet.completed_at).label("last_performed_at"),
        )
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            WorkoutSession.user_id == user_id,
            SessionSet.is_completed.is_(True),
        )
        .group_by(SessionSet.exercise_id)
    )
    result = await db.execute(stmt)
    rows = result.all()

    stats_map: dict[str, ExerciseStatsItem] = {}
    for r in rows:
        stats_map[r.exercise_id] = ExerciseStatsItem(
            exercise_id=r.exercise_id,
            sessions_count=r.sessions_count,
            sets_count=r.sets_count,
            max_weight=float(r.max_weight) if r.max_weight is not None else None,
            best_e1rm=float(r.best_e1rm) if r.best_e1rm is not None else None,
            last_performed_at=r.last_performed_at,
        )

    return stats_map


async def get_exercise_history(
    db: AsyncSession,
    exercise_id: str,
    user_id: str,
) -> ExerciseHistoryResponse:
    """Получить подробную историю выполнения упражнения пользователем."""
    ex_stmt = select(Exercise).where(Exercise.id == exercise_id)
    ex_res = await db.execute(ex_stmt)
    exercise = ex_res.scalar_one_or_none()

    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Упражнение не найдено",
        )

    # Загрузить все завершенные сеты этого упражнения
    stmt = (
        select(SessionSet, WorkoutSession.start_time, Workout.title.label("workout_title"))
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .outerjoin(Workout, WorkoutSession.workout_id == Workout.id)
        .where(
            WorkoutSession.user_id == user_id,
            SessionSet.exercise_id == exercise_id,
            SessionSet.is_completed.is_(True),
        )
        .order_by(WorkoutSession.start_time.desc(), SessionSet.set_order.asc())
    )
    result = await db.execute(stmt)
    rows = result.all()

    # Группируем сеты по session_id
    sessions_dict: dict[str, ExerciseHistorySession] = {}
    total_tonnage = 0.0
    max_weight: float | None = None
    best_e1rm: float | None = None
    total_sets = 0

    for s_set, start_time, workout_title in rows:
        total_sets += 1
        weight = float(s_set.fact_weight) if s_set.fact_weight is not None else float(s_set.plan_weight)
        reps = s_set.fact_reps if s_set.fact_reps is not None else s_set.plan_reps
        tonnage = weight * reps
        total_tonnage += tonnage

        if s_set.fact_weight is not None:
            fw = float(s_set.fact_weight)
            if max_weight is None or fw > max_weight:
                max_weight = fw

        if s_set.computed_e1rm is not None:
            e1rm = float(s_set.computed_e1rm)
            if best_e1rm is None or e1rm > best_e1rm:
                best_e1rm = e1rm

        sess_id = s_set.session_id
        if sess_id not in sessions_dict:
            sessions_dict[sess_id] = ExerciseHistorySession(
                session_id=sess_id,
                start_time=start_time,
                workout_title=workout_title,
                sets=[],
            )

        sessions_dict[sess_id].sets.append(
            ExerciseHistorySet(
                id=s_set.id,
                set_order=s_set.set_order,
                set_type=s_set.set_type,
                plan_weight=float(s_set.plan_weight),
                plan_reps=s_set.plan_reps,
                plan_rpe=float(s_set.plan_rpe),
                fact_weight=float(s_set.fact_weight) if s_set.fact_weight is not None else None,
                fact_reps=s_set.fact_reps,
                fact_rpe=float(s_set.fact_rpe) if s_set.fact_rpe is not None else None,
                computed_e1rm=float(s_set.computed_e1rm) if s_set.computed_e1rm is not None else None,
                is_completed=s_set.is_completed,
            )
        )

    return ExerciseHistoryResponse(
        exercise_id=exercise.id,
        exercise_name=exercise.name,
        primary_muscle=exercise.primary_muscle.value if hasattr(exercise.primary_muscle, "value") else str(exercise.primary_muscle),
        category=exercise.category.value if hasattr(exercise.category, "value") else str(exercise.category),
        is_compound=exercise.is_compound,
        total_sessions=len(sessions_dict),
        total_sets=total_sets,
        max_weight=max_weight,
        best_e1rm=best_e1rm,
        total_tonnage=round(total_tonnage, 1),
        sessions=list(sessions_dict.values()),
    )
