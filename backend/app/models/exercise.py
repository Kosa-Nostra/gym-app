"""
Модель упражнения (exercises).
"""

import enum
from uuid import uuid4

from sqlalchemy import Enum, String, Boolean, ForeignKey, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class ExerciseCategory(str, enum.Enum):
    """Категории упражнений."""
    squat = "squat"
    bench = "bench"
    deadlift = "deadlift"
    overhead_press = "overhead_press"
    accessory = "accessory"


class TargetMuscleGroup(str, enum.Enum):
    """Целевые мышечные группы."""
    chest = "chest"
    back = "back"
    quads = "quads"
    hamstrings = "hamstrings"
    glutes = "glutes"
    shoulders = "shoulders"
    arms = "arms"
    core = "core"


class Exercise(Base):
    """ORM-модель таблицы exercises — каталог упражнений."""

    __tablename__ = "exercises"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    category: Mapped[ExerciseCategory] = mapped_column(
        Enum(ExerciseCategory, native_enum=False),
        nullable=False,
    )
    primary_muscle: Mapped[TargetMuscleGroup] = mapped_column(
        Enum(TargetMuscleGroup, native_enum=False),
        nullable=False,
    )
    is_compound: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by_user_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    is_custom: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    __table_args__ = (
        Index("idx_exercises_muscle", "primary_muscle"),
    )

    # Связи
    created_by_user: Mapped["User | None"] = relationship(  # type: ignore[name-defined]
        "User", back_populates="exercises"
    )
    workout_exercises: Mapped[list["WorkoutExercise"]] = relationship(  # type: ignore[name-defined]
        "WorkoutExercise", back_populates="exercise"
    )
    session_sets: Mapped[list["SessionSet"]] = relationship(  # type: ignore[name-defined]
        "SessionSet", back_populates="exercise"
    )
