"""
Сервис аналитики — тренды e1RM, еженедельные Hard Sets, статус утомляемости (Deload).
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.exercise import Exercise
from app.models.session import WorkoutSession
from app.models.session_set import SessionSet, SetType
from app.schemas.analytics import (
    E1RMDataPoint,
    E1RMTrendResponse,
    FatigueStatusResponse,
    HardSetsWeeklyResponse,
    MuscleGroupSets,
)
from app.services.math_engine import (
    classify_hard_sets_weekly,
    detect_deload,
    is_hard_set,
)


def _parse_period(period: str) -> int:
    """Парсинг строки периода (например, '90d') в количество дней."""
    if period.endswith("d"):
        try:
            return int(period[:-1])
        except ValueError:
            return 90
    return 90


async def get_e1rm_trend(
    db: AsyncSession,
    user_id: str,
    exercise_id: str,
    period: str = "90d",
) -> E1RMTrendResponse:
    """Получить тренд e1RM для конкретного упражнения за период."""
    days = _parse_period(period)
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    # Получить название упражнения
    ex_stmt = select(Exercise).where(Exercise.id == exercise_id)
    ex_result = await db.execute(ex_stmt)
    exercise = ex_result.scalar_one_or_none()
    exercise_name = exercise.name if exercise else "Упражнение"

    # Выбрать завершенные подходы с computed_e1rm
    stmt = (
        select(SessionSet)
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            and_(
                WorkoutSession.user_id == user_id,
                SessionSet.exercise_id == exercise_id,
                SessionSet.is_completed.is_(True),
                SessionSet.computed_e1rm.is_not(None),
                SessionSet.completed_at >= cutoff,
            )
        )
        .order_by(SessionSet.completed_at.asc())
    )
    result = await db.execute(stmt)
    sets = result.scalars().all()

    data_points: list[E1RMDataPoint] = []
    for s in sets:
        if (
            s.computed_e1rm is not None
            and s.fact_weight is not None
            and s.fact_reps is not None
            and s.fact_rpe is not None
            and s.completed_at is not None
        ):
            data_points.append(
                E1RMDataPoint(
                    date=s.completed_at,
                    e1rm=float(s.computed_e1rm),
                    weight_kg=float(s.fact_weight),
                    reps=s.fact_reps,
                    rpe=float(s.fact_rpe),
                )
            )

    current_e1rm = data_points[-1].e1rm if data_points else None
    best_e1rm = max((dp.e1rm for dp in data_points), default=None)

    return E1RMTrendResponse(
        exercise_id=exercise_id,
        exercise_name=exercise_name,
        period_days=days,
        data_points=data_points,
        current_e1rm=current_e1rm,
        best_e1rm=best_e1rm,
    )


async def get_hard_sets_weekly(
    db: AsyncSession,
    user_id: str,
) -> HardSetsWeeklyResponse:
    """Получить еженедельный отчёт по hard-подходам по мышечным группам."""
    now = datetime.now(timezone.utc)
    week_start = now - timedelta(days=now.weekday())
    week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = week_start + timedelta(days=7)

    # Выбрать все завершённые подходы за текущую неделю
    stmt = (
        select(SessionSet, Exercise.primary_muscle)
        .join(Exercise, SessionSet.exercise_id == Exercise.id)
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            and_(
                WorkoutSession.user_id == user_id,
                SessionSet.is_completed.is_(True),
                SessionSet.completed_at >= week_start,
                SessionSet.completed_at < week_end,
            )
        )
    )
    result = await db.execute(stmt)
    rows = result.all()

    # Подсчитать hard-подходы по мышечным группам
    sets_by_muscle: dict[str, int] = {}
    for session_set, muscle in rows:
        muscle_val = muscle.value if hasattr(muscle, "value") else str(muscle)
        rpe_val = float(session_set.fact_rpe) if session_set.fact_rpe is not None else None
        if is_hard_set(session_set.set_type, rpe_val):
            sets_by_muscle[muscle_val] = sets_by_muscle.get(muscle_val, 0) + 1

    summaries = classify_hard_sets_weekly(sets_by_muscle)

    muscle_groups = [
        MuscleGroupSets(
            muscle_group=s.muscle_group,
            hard_sets=s.count,
            norm_min=s.norm_min,
            norm_max=s.norm_max,
            warning=s.warning,
            warning_message=s.warning_message,
        )
        for s in summaries
    ]

    total_hard = sum(s.count for s in summaries)

    return HardSetsWeeklyResponse(
        week_start=week_start,
        week_end=week_end,
        muscle_groups=muscle_groups,
        total_hard_sets=total_hard,
    )


async def get_fatigue_status(
    db: AsyncSession,
    user_id: str,
) -> FatigueStatusResponse:
    """Определить статус утомляемости и рекомендацию Deload."""
    stmt = (
        select(SessionSet)
        .join(WorkoutSession, SessionSet.session_id == WorkoutSession.id)
        .where(
            and_(
                WorkoutSession.user_id == user_id,
                SessionSet.is_completed.is_(True),
                SessionSet.set_type == SetType.work.value,
                SessionSet.delta_rpe.is_not(None),
            )
        )
        .order_by(SessionSet.completed_at.desc())
        .limit(20)
    )
    result = await db.execute(stmt)
    recent_sets = list(reversed(result.scalars().all()))

    delta_rpe_values = [
        float(s.delta_rpe) for s in recent_sets if s.delta_rpe is not None
    ]

    # Собрать e1RM и RPE по сессиям
    e1rm_by_session: list[tuple[float, float]] = []
    session_ids_seen: set[str] = set()
    for s in recent_sets:
        if s.computed_e1rm is not None and s.session_id not in session_ids_seen:
            session_ids_seen.add(s.session_id)
            rpe_val = float(s.fact_rpe) if s.fact_rpe is not None else 8.0
            e1rm_by_session.append((float(s.computed_e1rm), rpe_val))

    e1rm_history = [x[0] for x in e1rm_by_session[-5:]] if e1rm_by_session else None
    rpe_history = [x[1] for x in e1rm_by_session[-5:]] if e1rm_by_session else None

    recommendation = detect_deload(delta_rpe_values, e1rm_history, rpe_history)

    rec_text = "Продолжайте тренировки по плану."
    if recommendation.needs_deload:
        rec_text = (
            f"Рекомендуется разгрузочная неделя (Deload): снизить количество рабочих подходов на "
            f"{recommendation.hard_set_reduction_pct:.0f}%, "
            f"снизить веса снарядов на {recommendation.weight_reduction_pct:.0f}%."
        )

    return FatigueStatusResponse(
        needs_deload=recommendation.needs_deload,
        triggers=recommendation.triggers,
        avg_delta_rpe=recommendation.avg_delta_rpe,
        e1rm_drop_pct=recommendation.e1rm_drop_pct,
        recommendation=rec_text,
    )
