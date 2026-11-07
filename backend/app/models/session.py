"""
Модель фактической тренировочной сессии (workout_sessions).
"""

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, Text, CheckConstraint, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class WorkoutSession(Base):
    """ORM-модель таблицы workout_sessions — конкретная тренировочная сессия."""

    __tablename__ = "workout_sessions"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workout_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("workouts.id", ondelete="SET NULL"),
        nullable=True,
    )
    start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    end_time: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    readiness_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_tonnage: Mapped[float] = mapped_column(
        Numeric(10, 2), default=0.0, nullable=False
    )
    hard_sets_count: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        CheckConstraint(
            "readiness_score IS NULL OR (readiness_score >= 1 AND readiness_score <= 10)",
            name="check_readiness_score_range",
        ),
        Index("idx_sessions_user_date", "user_id", start_time.desc()),
    )

    # Связи
    user: Mapped["User"] = relationship("User", back_populates="sessions")  # type: ignore[name-defined]
    workout: Mapped["Workout | None"] = relationship("Workout", back_populates="sessions")  # type: ignore[name-defined]
    sets: Mapped[list["SessionSet"]] = relationship(  # type: ignore[name-defined]
        "SessionSet",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="SessionSet.set_order",
    )
