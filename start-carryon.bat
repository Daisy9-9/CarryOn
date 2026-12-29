@echo off
REM Starts the whole CarryOn project: backend, Telegram bot and website.
cd /d "%~dp0"

start "CarryOn Backend" cmd /k "cd backend && php artisan serve --port=8000"
start "CarryOn Telegram bot" cmd /k "cd backend && php artisan telegram:poll"

REM Give the backend 3 seconds to start before the website
timeout /t 3 >nul
start "CarryOn Website" cmd /k "npm run dev"