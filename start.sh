#!/usr/bin/env bash
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR" || exit

echo "======================================================================"
echo "   🏋️ GYM_APP: Персональное планирование и авторегуляция нагрузок"
echo "======================================================================"
echo ""
echo "Выберите режим работы:"
echo ""
echo " [1] Запуск ВСЕГО приложения (Бэкенд на :8000 + Фронтенд на :5173)"
echo " [2] Запуск только Backend FastAPI (http://127.0.0.1:8000)"
echo " [3] Запуск только Frontend React (http://localhost:5173)"
echo " [4] Запуск через Docker Compose (Docker Desktop для Mac)"
echo " [5] Запуск тестов математического движка (pytest)"
echo " [6] Выход"
echo ""

read -rp "Введите номер (1-6): " choice

case "$choice" in
  1)
    echo ""
    echo "[1/2] Запуск бэкенда FastAPI в фоне..."
    "$PROJECT_DIR/start-backend.sh" &
    BACKEND_PID=$!
    sleep 2

    echo "[2/2] Запуск фронтенда Vite..."
    trap 'kill $BACKEND_PID 2>/dev/null; exit' SIGINT SIGTERM EXIT
    "$PROJECT_DIR/start-frontend.sh"
    ;;
  2)
    "$PROJECT_DIR/start-backend.sh"
    ;;
  3)
    "$PROJECT_DIR/start-frontend.sh"
    ;;
  4)
    echo "Запуск Docker Compose..."
    docker compose up --build
    ;;
  5)
    echo "Запуск тестов математического ядра..."
    cd "$PROJECT_DIR/backend" || exit
    if [ ! -d "venv" ]; then
        python3 -m venv venv
        ./venv/bin/pip install -r requirements.txt
    fi
    ./venv/bin/pytest tests/test_math_engine.py -v
    ;;
  *)
    echo "До свидания!"
    exit 0
    ;;
esac

