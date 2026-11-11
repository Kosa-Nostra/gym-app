"""
FastAPI Application Factory — точка входа приложения GYM_APP.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, exercises, programs, sessions, analytics
from app.core.database import Base, engine
from app.seed.exercises import seed_exercises


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Действия при запуске и остановке приложения."""
    # Автоматическое создание всех таблиц, если они ещё не созданы
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Заполнить базу начальными упражнениями
    await seed_exercises()
    yield


def create_app() -> FastAPI:
    """Фабрика FastAPI-приложения."""
    application = FastAPI(
        title="PeakLift — Планирование тренировок",
        description="Бэкенд PeakLift для планирования силовых тренировок с авторегуляцией нагрузки",
        version="1.0.0",
        lifespan=lifespan,
    )

    # CORS
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Подключение роутеров API v1
    api_prefix = "/api/v1"
    application.include_router(auth.router, prefix=api_prefix)
    application.include_router(exercises.router, prefix=api_prefix)
    application.include_router(programs.router, prefix=api_prefix)
    application.include_router(sessions.router, prefix=api_prefix)
    application.include_router(analytics.router, prefix=api_prefix)

    @application.get("/health", tags=["Health"])
    async def health_check():
        """Проверка работоспособности сервиса."""
        return {"status": "ok"}

    return application


app = create_app()
