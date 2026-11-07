"""
Pydantic-схемы для упражнений.
"""

from datetime import datetime
from pydantic import BaseModel, Field


class ExerciseCreate(BaseModel):
    """Создание пользовательского упражнения."""
    name: str = Field(..., min_length=1, max_length=150)
    category: str
    primary_muscle: str
    description: str | None = None
    is_compound: bool = True


class ExerciseResponse(BaseModel):
    """Ответ с данными упражнения."""
    id: str
    name: str
    category: str
    primary_muscle: str
    description: str | None = None
    is_compound: bool
    is_custom: bool
    created_by_user_id: str | None = None

    model_config = {"from_attributes": True}


class ExerciseListResponse(BaseModel):
    """Список упражнений."""
    items: list[ExerciseResponse]
    total: int


class ExerciseStatsItem(BaseModel):
    """Статистика выполнения упражнения пользователем."""
    exercise_id: str
    sessions_count: int = 0
    sets_count: int = 0
    max_weight: float | None = None
    best_e1rm: float | None = None
    last_performed_at: datetime | None = None


class ExerciseHistorySet(BaseModel):
    """Данные подхода в истории упражнения."""
    id: str
    set_order: int
    set_type: str
    plan_weight: float
    plan_reps: int
    plan_rpe: float
    fact_weight: float | None = None
    fact_reps: int | None = None
    fact_rpe: float | None = None
    computed_e1rm: float | None = None
    is_completed: bool


class ExerciseHistorySession(BaseModel):
    """Группа подходов конкретной тренировки."""
    session_id: str
    start_time: datetime
    workout_title: str | None = None
    sets: list[ExerciseHistorySet]


class ExerciseHistoryResponse(BaseModel):
    """Полная история выполнений упражнения пользователем."""
    exercise_id: str
    exercise_name: str
    primary_muscle: str
    category: str
    is_compound: bool
    total_sessions: int
    total_sets: int
    max_weight: float | None = None
    best_e1rm: float | None = None
    total_tonnage: float = 0.0
    sessions: list[ExerciseHistorySession]
