"""
Модель пользователя (users).
"""

import enum
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Enum, String, DateTime, Numeric, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class UserRole(str, enum.Enum):
    """Роли пользователей."""
    athlete = "athlete"
    coach = "coach"
    admin = "admin"


class User(Base):
    """ORM-модель таблицы users."""

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, native_enum=False),
        default=UserRole.athlete,
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    oauth_provider: Mapped[str | None] = mapped_column(String(50), nullable=True)
    oauth_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    sensitivity_k: Mapped[float] = mapped_column(
        Numeric(4, 3), default=0.030, nullable=False
    )
    weight_step: Mapped[float] = mapped_column(
        Numeric(4, 2), default=2.50, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Связи
    programs: Mapped[list["Program"]] = relationship(  # type: ignore[name-defined]
        "Program", back_populates="user", cascade="all, delete-orphan"
    )
    exercises: Mapped[list["Exercise"]] = relationship(  # type: ignore[name-defined]
        "Exercise", back_populates="created_by_user", cascade="all, delete-orphan"
    )
    sessions: Mapped[list["WorkoutSession"]] = relationship(  # type: ignore[name-defined]
        "WorkoutSession", back_populates="user", cascade="all, delete-orphan"
    )
