"""
Pydantic-схемы для тренировочных сессий и подходов.
"""

from datetime import datetime
from pydantic import BaseModel, Field


# ─── Подходы ───

class CompleteSetSchema(BaseModel):
    """Спецификация запроса завершения подхода."""
    fact_weight: float = Field(..., gt=0.0, description="Фактический поднятый вес (кг)")
    fact_reps: int = Field(..., ge=1, le=30, description="Фактическое количество повторений")
    fact_rpe: float = Field(..., ge=6.0, le=10.0, description="Фактический RPE (от 6.0 до 10.0)")
    set_type: str = Field(default="work", description="Тип подхода: warmup, work, drop, failure")


class CompleteSetResultData(BaseModel):
    """Данные ответа авторегуляции подхода."""
    set_id: str
    delta_rpe: float
    computed_e1rm: float | None
    recommended_next_weight: float
    rest_timer_seconds: int
    is_hard_set: bool
    deload_warning: bool
    feedback_message: str


class CompleteSetResponse(BaseModel):
    """Стандартный ответ завершения подхода."""
    success: bool = True
    data: CompleteSetResultData


class SessionSetResponse(BaseModel):
    """Детальная информация о подходе."""
    id: str
    session_id: str
    exercise_id: str
    exercise_name: str | None = None
    set_order: int
    set_type: str
    plan_weight: float
    plan_reps: int
    plan_rpe: float
    fact_weight: float | None = None
    fact_reps: int | None = None
    fact_rpe: float | None = None
    fact_rir: float | None = None
    delta_rpe: float | None = None
    computed_e1rm: float | None = None
    recommended_next_weight: float | None = None
    is_completed: bool
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}


# ─── Сессии ───

class SessionStartRequest(BaseModel):
    """Запрос на начало тренировочной сессии."""
    workout_id: str | None = None


class SessionFinishRequest(BaseModel):
    """Запрос на завершение сессии."""
    readiness_score: int | None = Field(default=None, ge=1, le=10)
    notes: str | None = None


class SessionUpdateRequest(BaseModel):
    """Запрос на редактирование тренировочной сессии."""
    start_time: datetime | None = None
    notes: str | None = None
    readiness_score: int | None = Field(default=None, ge=1, le=10)


class AddExerciseToSessionRequest(BaseModel):
    """Запрос на добавление упражнения в активную тренировочную сессию."""
    exercise_id: str
    target_sets: int = Field(default=3, ge=1, le=20)
    plan_weight: float | None = Field(default=None, ge=0.0)
    plan_reps: int = Field(default=10, ge=1, le=50)
    plan_rpe: float = Field(default=8.0, ge=6.0, le=10.0)


class AddSetToExerciseRequest(BaseModel):
    """Запрос на добавление подхода к упражнению в сессии."""
    plan_weight: float | None = Field(default=None, ge=0.0)
    plan_reps: int | None = Field(default=None, ge=1, le=50)
    plan_rpe: float | None = Field(default=None, ge=6.0, le=10.0)


class SwapExerciseInSessionRequest(BaseModel):
    """Запрос на замену упражнения в сессии."""
    new_exercise_id: str


class SessionResponse(BaseModel):
    """Ответ — тренировочная сессия."""
    id: str
    user_id: str
    workout_id: str | None
    start_time: datetime
    end_time: datetime | None
    is_completed: bool
    readiness_score: int | None
    total_tonnage: float
    hard_sets_count: int
    notes: str | None
    sets: list[SessionSetResponse] = []

    model_config = {"from_attributes": True}


class SessionListResponse(BaseModel):
    """Список сессий пользователя."""
    items: list[SessionResponse]
    total: int
