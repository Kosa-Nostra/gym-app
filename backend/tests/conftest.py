"""
Конфигурация pytest для тестирования API и сервисов.
"""

import sys
from pathlib import Path

# Добавляем backend в sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import pytest_asyncio
from app.core.database import engine


@pytest_asyncio.fixture(autouse=True)
async def cleanup_db_engine():
    await engine.dispose()
    yield
    await engine.dispose()


