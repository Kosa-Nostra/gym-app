"""
Pydantic-схемы для аналитики.
"""

from datetime import datetime

from pydantic import BaseModel


class E1RMDataPoint(BaseModel):
    """Одна точка данных e1RM на графике."""
    date: datetime
    e1rm: float
    weight_kg: float
    reps: int
    rpe: float


class E1RMTrendResponse(BaseModel):
    """Тренд e1RM за период."""
    exercise_id: str
    exercise_name: str
    period_days: int
    data_points: list[E1RMDataPoint]
    current_e1rm: float | None
    best_e1rm: float | None


class MuscleGroupSets(BaseModel):
    """Количество hard-подходов по мышечной группе за неделю."""
    muscle_group: str
    hard_sets: int
    norm_min: int = 10
    norm_max: int = 20
    warning: bool = False
    warning_message: str | None = None


class HardSetsWeeklyResponse(BaseModel):
    """Еженедельный отчёт по hard-подходам."""
    week_start: datetime
    week_end: datetime
    muscle_groups: list[MuscleGroupSets]
    total_hard_sets: int


class FatigueStatusResponse(BaseModel):
    """Статус утомляемости / необходимость deload."""
    needs_deload: bool
    triggers: list[str]
    avg_delta_rpe: float | None
    e1rm_drop_pct: float | None
    recommendation: str
