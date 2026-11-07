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
    chest = "chest"                # Грудь
    front_delts = "front_delts"    # Передняя дельта
    middle_delts = "middle_delts"  # Средняя дельта
    rear_delts = "rear_delts"      # Задняя дельта
    shoulders = "shoulders"        # Плечи (общие)
    biceps = "biceps"              # Бицепс
    triceps = "triceps"            # Трицепс
    forearms = "forearms"          # Предплечья
    arms = "arms"                  # Руки (общие)
    lats = "lats"                  # Широчайшие
    upper_back = "upper_back"      # Верх спины / Трапеции
    lower_back = "lower_back"      # Поясница / Разгибатели
    back = "back"                  # Спина (общие)
    neck = "neck"                  # Шея
    abs = "abs"                    # Пресс
    core = "core"                  # Кор
    glutes = "glutes"              # Ягодицы
    hamstrings = "hamstrings"      # Бицепс бедра
    quadriceps = "quadriceps"      # Квадрицепсы
    quads = "quads"                # Квадрицепсы (алиас)
    abductors = "abductors"        # Отводящие
    adductors = "adductors"        # Приводящие
    calves = "calves"              # Икры
    olympic = "olympic"            # Тяжелая атлетика
    full_body = "full_body"        # Всё тело
    other = "other"                # Другое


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
