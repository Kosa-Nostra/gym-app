"""
Модель тренировочного дня (workouts).
"""

from uuid import uuid4

from sqlalchemy import String, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Workout(Base):
    """ORM-модель таблицы workouts — тренировочный день в программе."""

    __tablename__ = "workouts"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    program_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("programs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    day_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False)

    # Связи
    program: Mapped["Program"] = relationship("Program", back_populates="workouts")  # type: ignore[name-defined]
    workout_exercises: Mapped[list["WorkoutExercise"]] = relationship(  # type: ignore[name-defined]
        "WorkoutExercise",
        back_populates="workout",
        cascade="all, delete-orphan",
        order_by="WorkoutExercise.order_index",
    )
    sessions: Mapped[list["WorkoutSession"]] = relationship(  # type: ignore[name-defined]
        "WorkoutSession", back_populates="workout"
    )
