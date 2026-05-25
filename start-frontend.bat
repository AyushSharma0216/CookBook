@echo off
title CookBook Frontend (Vite + React)
cd /d "%~dp0"
echo.
echo  =======================================================
echo   CookBook frontend - opening on http://localhost:5173
echo   Keep this window open while you work.
echo   Press Ctrl+C to stop.
echo  =======================================================
echo.
npm run dev
pause
