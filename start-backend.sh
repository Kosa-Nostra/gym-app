#!/usr/bin/env bash
cd "$(dirname "$0")/backend" || exit

echo "========================================================"
echo "       🚀 Запуск FastAPI сервера (порт 8000)"
echo "========================================================"
echo ""

# Проверка и создание виртуального окружения при первом запуске
if [ ! -d "venv" ]; then
    echo "Создание виртуального окружения Python..."
    python3 -m venv venv
    ./venv/bin/pip install --upgrade pip
    ./venv/bin/pip install -r requirements.txt
fi

./venv/bin/python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

