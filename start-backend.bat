@echo off
chcp 65001 > nul
title GYM_APP — Backend (FastAPI)
echo ========================================================
echo        🚀 Запуск FastAPI сервера (порт 8000)
echo ========================================================
echo.
cd /d "%~dp0backend"
"%~dp0backend\venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause

