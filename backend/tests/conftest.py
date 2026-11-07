"""
Конфигурация pytest для тестирования API и сервисов.
"""

import sys
from pathlib import Path

# Добавляем backend в sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

