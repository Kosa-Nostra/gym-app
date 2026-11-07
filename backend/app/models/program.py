"""
Модель тренировочной программы (programs).
"""

import enum
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Enum, String, Boolean, DateTime, ForeignKey, Integer, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class PeriodizationType(str, enum.Enum):
    """Типы периодизации."""
    linear = "linear"
    dup = "dup"
    block = "block"


class Program(Base):
    """ORM-модель таблицы programs."""

    __tablename__ = "programs"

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
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    periodization: Mapped[PeriodizationType] = mapped_column(
        Enum(PeriodizationType, native_enum=False),
        default=PeriodizationType.dup,
        nullable=False,
    )
    microcycles_count: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    meta_params: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Связи
    user: Mapped["User"] = relationship("User", back_populates="programs")  # type: ignore[name-defined]
    workouts: Mapped[list["Workout"]] = relationship(  # type: ignore[name-defined]
        "Workout",
        back_populates="program",
        cascade="all, delete-orphan",
        order_by="Workout.order_index",
    )
