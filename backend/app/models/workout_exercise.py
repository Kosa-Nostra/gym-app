"""
Модель упражнения в тренировочном дне (workout_exercises).
"""

from uuid import uuid4

from sqlalchemy import ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class WorkoutExercise(Base):
    """ORM-модель таблицы workout_exercises."""

    __tablename__ = "workout_exercises"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    workout_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("workouts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    exercise_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("exercises.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)
    target_sets_count: Mapped[int] = mapped_column(Integer, nullable=False)
    target_reps: Mapped[int] = mapped_column(Integer, nullable=False)
    target_intensity_pct: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    target_rpe: Mapped[float] = mapped_column(Numeric(3, 1), default=8.0, nullable=False)
    rest_seconds: Mapped[int] = mapped_column(Integer, default=180, nullable=False)

    # Связи
    workout: Mapped["Workout"] = relationship("Workout", back_populates="workout_exercises")  # type: ignore[name-defined]
    exercise: Mapped["Exercise"] = relationship("Exercise", back_populates="workout_exercises")  # type: ignore[name-defined]
