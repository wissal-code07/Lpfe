@echo off
chcp 65001 >nul
title Djezzy Recrutement
echo ============================================
echo   Djezzy Recrutement - demarrage
echo ============================================

where python >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERREUR] Python est introuvable. Installez Python 3.10 ou plus recent : https://www.python.org/downloads/
  echo          Cochez "Add Python to PATH" pendant l'installation.
  pause & exit /b 1
)
where npm >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERREUR] Node.js est introuvable. Installez Node.js 18 ou plus recent : https://nodejs.org/
  pause & exit /b 1
)

cd /d "%~dp0backend-djezzy-main"
if not exist venv (
  echo [1/4] Creation de l'environnement Python...
  python -m venv venv || (echo [ERREUR] Creation du venv impossible & pause & exit /b 1)
)
call venv\Scripts\activate.bat
echo [2/4] Installation des dependances Python (la premiere fois peut prendre quelques minutes)...
python -m pip install --disable-pip-version-check -q -r requirements.txt || (echo [ERREUR] pip install a echoue & pause & exit /b 1)
echo [3/4] Preparation de la base de donnees...
python manage.py init_projet || (echo [ERREUR] Initialisation impossible & pause & exit /b 1)
start "Backend Django - http://127.0.0.1:8000" cmd /k "venv\Scripts\activate.bat && python manage.py runserver 127.0.0.1:8000"

cd /d "%~dp0frontend_djezzy-main"
if not exist node_modules (
  echo [4/4] Installation des dependances du frontend...
  call npm install --no-audit --no-fund || (echo [ERREUR] npm install a echoue & pause & exit /b 1)
)
echo.
echo Backend  : http://127.0.0.1:8000
echo Frontend : http://localhost:3000  (s'ouvre automatiquement)
echo Fermez les deux fenetres pour arreter l'application.
start "Frontend React - http://localhost:3000" cmd /k "npm start"
