"""
Pydantic-схемы для тренировочных программ и шаблонов.
"""

from datetime import datetime
from pydantic import BaseModel, Field


# ─── Вложенные схемы ───

class WorkoutExerciseCreate(BaseModel):
    """Создание упражнения в рамках тренировочного дня."""
    exercise_id: str
    order_index: int = 1
    target_sets_count: int = Field(3, ge=1, le=20)
    target_reps: int = Field(5, ge=1, le=50)
    target_intensity_pct: float | None = Field(None, ge=10.0, le=100.0)
    target_rpe: float = Field(8.0, ge=6.0, le=10.0)
    rest_seconds: int = Field(180, ge=30, le=600)


class WorkoutExerciseResponse(BaseModel):
    """Ответ — упражнение внутри тренировки."""
    id: str
    workout_id: str
    exercise_id: str
    exercise_name: str | None = None
    order_index: int
    target_sets_count: int
    target_reps: int
    target_intensity_pct: float | None = None
    target_rpe: float
    rest_seconds: int

    model_config = {"from_attributes": True}


class WorkoutCreate(BaseModel):
    """Создание тренировочного дня."""
    day_number: int = Field(..., ge=1)
    title: str = Field(..., min_length=1, max_length=100)
    order_index: int = 1
    exercises: list[WorkoutExerciseCreate] = []


class WorkoutResponse(BaseModel):
    """Ответ — тренировочный день."""
    id: str
    program_id: str
    day_number: int
    title: str
    order_index: int
    workout_exercises: list[WorkoutExerciseResponse] = []

    model_config = {"from_attributes": True}


# ─── Программа ───

class ProgramCreate(BaseModel):
    """Создание программы тренировок."""
    title: str = Field(..., min_length=1, max_length=150)
    description: str | None = None
    periodization: str = Field("dup", description="linear, dup, block")
    microcycles_count: int = Field(4, ge=1, le=52)
    meta_params: dict = Field(default_factory=dict)
    workouts: list[WorkoutCreate] = []


class ProgramUpdate(BaseModel):
    """Обновление параметров программы."""
    title: str | None = None
    description: str | None = None
    periodization: str | None = None
    microcycles_count: int | None = Field(None, ge=1, le=52)
    is_active: bool | None = None
    meta_params: dict | None = None
    workouts: list[WorkoutCreate] | None = None


class ProgramResponse(BaseModel):
    """Ответ — программа."""
    id: str
    user_id: str
    title: str
    description: str | None = None
    periodization: str
    microcycles_count: int
    is_active: bool
    meta_params: dict = {}
    created_at: datetime
    workouts: list[WorkoutResponse] = []

    model_config = {"from_attributes": True}


class ProgramDetailResponse(ProgramResponse):
    """Ответ — программа со всеми тренировками и упражнениями."""
    pass
