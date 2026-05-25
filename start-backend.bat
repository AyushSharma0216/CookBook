@echo off
title CookBook Backend (Laravel + MongoDB)
cd /d "%~dp0backend"
echo.
echo  =======================================================
echo   CookBook backend running on http://localhost:8000
echo   Keep this window open while you work.
echo   Press Ctrl+C to stop.
echo  =======================================================
echo.
php artisan serve --host=0.0.0.0 --port=8000
pause
