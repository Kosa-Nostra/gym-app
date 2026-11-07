"""
Pydantic-схемы для упражнений.
"""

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
