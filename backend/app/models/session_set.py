"""
Модель фактического подхода (session_sets) — ядро расчетов авторегуляции.
"""

import enum
from datetime import datetime
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, String, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class SetType(str, enum.Enum):
    """Типы подходов."""
    warmup = "warmup"
    work = "work"
    drop = "drop"
    failure = "failure"


class SessionSet(Base):
    """ORM-модель таблицы session_sets — конкретный подход в сессии."""

    __tablename__ = "session_sets"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("workout_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    exercise_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("exercises.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    set_order: Mapped[int] = mapped_column(Integer, nullable=False)
    set_type: Mapped[str] = mapped_column(
        String(20), default=SetType.work.value, nullable=False
    )

    # Плановые параметры
    plan_weight: Mapped[float] = mapped_column(Numeric(6, 2), nullable=False)
    plan_reps: Mapped[int] = mapped_column(Integer, nullable=False)
    plan_rpe: Mapped[float] = mapped_column(Numeric(3, 1), nullable=False)

    # Фактические параметры
    fact_weight: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    fact_reps: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fact_rpe: Mapped[float | None] = mapped_column(Numeric(3, 1), nullable=True)
    fact_rir: Mapped[float | None] = mapped_column(Numeric(3, 1), nullable=True)

    # Результаты математического движка
    delta_rpe: Mapped[float | None] = mapped_column(Numeric(3, 1), nullable=True)
    computed_e1rm: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    recommended_next_weight: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)

    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    __table_args__ = (
        Index("idx_sets_exercise_completed", "exercise_id", completed_at.desc()),
    )

    # Связи
    session: Mapped["WorkoutSession"] = relationship(  # type: ignore[name-defined]
        "WorkoutSession", back_populates="sets"
    )
    exercise: Mapped["Exercise"] = relationship(  # type: ignore[name-defined]
        "Exercise", back_populates="session_sets"
    )
