@echo off
setlocal
cd /d "%~dp0"
title Furniture Sim

if not exist "node_modules" (
  echo Installing dependencies...
  call npm ci
  if errorlevel 1 (
    echo Install failed. Check that Node.js is installed.
    pause
    exit /b 1
  )
)

call npm run dev -- --port 5173 --strictPort --open
pause
