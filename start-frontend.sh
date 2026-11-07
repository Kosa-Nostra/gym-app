#!/usr/bin/env bash
cd "$(dirname "$0")/frontend" || exit

echo "========================================================"
echo "       🌐 Запуск React SPA (порт 5173)"
echo "========================================================"
echo ""

if [ ! -d "node_modules" ]; then
    echo "Установка npm зависимостей..."
    npm install
fi

npm run dev

