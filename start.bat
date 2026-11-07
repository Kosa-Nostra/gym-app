@echo off
chcp 65001 > nul
title GYM_APP — Сервис авторегуляции нагрузок

echo ======================================================================
echo    🏋️ GYM_APP: Персональное планирование и авторегуляция нагрузок
echo ======================================================================
echo.
echo Выберите режим работы:
echo.
echo  [1] Запуск ВСЕГО приложения (Бэкенд на :8000 + Фронтенд на :5173)
echo  [2] Запуск только Backend FastAPI (http://127.0.0.1:8000)
echo  [3] Запуск только Frontend React (http://localhost:5173)
echo  [4] Запуск через Docker Compose (требует Docker Desktop)
echo  [5] Запуск тестов математического движка (pytest)
echo  [6] Выход
echo.

set /p choice="Введите номер (1-6): "

if "%choice%"=="1" (
    echo.
    echo [1/2] Запуск бэкенда FastAPI в отдельном окне...
    start "GYM_APP Backend (FastAPI)" "%~dp0start-backend.bat"

    echo [2/2] Запуск фронтенда Vite...
    timeout /t 3 /nobreak > nul
    cd /d "%~dp0frontend"
    npm.cmd run dev
    exit /b
)

if "%choice%"=="2" (
    call "%~dp0start-backend.bat"
    exit /b
)

if "%choice%"=="3" (
    call "%~dp0start-frontend.bat"
    exit /b
)

if "%choice%"=="4" (
    echo.
    echo Запуск Docker Compose...
    docker compose up --build
    pause
    exit /b
)

if "%choice%"=="5" (
    echo.
    echo Запуск тестов математического движка...
    cd /d "%~dp0backend"
    "%~dp0backend\venv\Scripts\pytest.exe" tests/test_math_engine.py -v
    echo.
    pause
    exit /b
)

echo До свидания!
exit /b
