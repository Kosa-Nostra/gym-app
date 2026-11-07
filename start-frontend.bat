@echo off
chcp 65001 > nul
title GYM_APP — Frontend (React Vite)
echo ========================================================
echo        🌐 Запуск React SPA (порт 5173)
echo ========================================================
echo.
cd /d "%~dp0frontend"
npm.cmd run dev
pause

