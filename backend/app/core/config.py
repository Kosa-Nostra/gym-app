"""
Конфигурация приложения — Pydantic Settings.

Все параметры читаются из переменных окружения / .env файла.
По умолчанию используется SQLite для мгновенного локального запуска без Docker/WSL,
либо PostgreSQL при указании в DATABASE_URL.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Настройки приложения PeakLift."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ─── База данных ───
    DATABASE_URL: str = "sqlite+aiosqlite:///./gym_app.db"

    # ─── JWT / Безопасность ───
    SECRET_KEY: str = "super-secret-jwt-key-for-gym-app-diploma-2024-secure-token"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ─── Google OAuth ───
    GOOGLE_CLIENT_ID: str = (
        "573640505244-3abt7dr2i0gjitek2liv13evoi63dj84.apps.googleusercontent.com"
    )


settings = Settings()
