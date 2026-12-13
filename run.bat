@echo off
title Small Shop Inventory System
cd /d %~dp0
echo ============================================
echo  Small Shop Inventory System - starting...
echo ============================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed on this laptop.
  echo Please install Node.js LTS from https://nodejs.org then run this file again.
  pause
  exit /b 1
)
if not exist backend\.env (
  echo Creating backend\.env from .env.example ...
  copy backend\.env.example backend\.env >nul
)
if not exist backend\node_modules (
  echo First time setup: installing backend packages, please wait...
  cd backend
  call npm install
  echo Adding demo data to MongoDB...
  call npm run seed
  if errorlevel 1 (
    echo.
    echo [ERROR] Demo data could not be added. MongoDB is probably not installed or not running.
    echo Install MongoDB Community Server from https://www.mongodb.com/try/download/community
    echo Keep the option to install it as a Windows service, then run this file again.
    cd ..
    pause
    exit /b 1
  )
  cd ..
)
if not exist frontend\node_modules (
  echo First time setup: installing frontend packages, please wait...
  cd frontend
  call npm install
  cd ..
)
echo Starting backend on http://localhost:5000 ...
start "Shop Backend" cmd /k "cd /d %~dp0backend && npm run dev"
timeout /t 4 /nobreak >nul
echo Starting frontend on http://localhost:5173 ...
start "Shop Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 /nobreak >nul
start http://localhost:5173
echo.
echo Done. Login: admin@shop.local  Password: admin123
echo Keep the two black windows open while using the project.
echo Close those two windows to stop the project.
pause
