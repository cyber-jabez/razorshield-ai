@echo off
setlocal EnableDelayedExpansion

echo.
echo  ============================================
echo   RazorShield AI  ^|  One-Click Setup (Windows)
echo  ============================================
echo.

:: ── 1. Check Python ────────────────────────────────────────────
where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python 3.10+ from https://python.org
    pause & exit /b 1
)
for /f "tokens=2" %%v in ('python --version 2^>^&1') do set PYVER=%%v
echo [OK] Python %PYVER% found.

:: ── 2. Check Node ──────────────────────────────────────────────
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 18+ from https://nodejs.org
    pause & exit /b 1
)
for /f %%v in ('node --version') do set NODEVER=%%v
echo [OK] Node.js %NODEVER% found.

:: ── 3. Virtual environment ─────────────────────────────────────
if not exist ".venv\" (
    echo [SETUP] Creating Python virtual environment...
    python -m venv .venv
)
echo [OK] Virtual environment ready.

:: ── 4. Install backend dependencies ───────────────────────────
echo [SETUP] Installing Python dependencies...
call .venv\Scripts\activate.bat
pip install -r backend/requirements.txt --quiet
if errorlevel 1 ( echo [ERROR] pip install failed. & pause & exit /b 1 )
echo [OK] Python dependencies installed.

:: ── 5. Copy .env if missing ────────────────────────────────────
if not exist ".env" (
    echo [SETUP] Creating .env from .env.example ...
    copy .env.example .env >nul
    echo [INFO] Edit .env to add your LLM API key if needed.
)

:: ── 6. Check / generate ML model ──────────────────────────────
if not exist "ml\models\fraud_detector_xgb.joblib" (
    echo [SETUP] ML model not found - training XGBoost model (this takes ~2 min)...
    python ml/train.py
    if errorlevel 1 ( echo [ERROR] ML training failed. & pause & exit /b 1 )
    echo [OK] ML model trained and saved.
) else (
    echo [OK] ML model artifact found.
)

:: ── 7. Seed database ───────────────────────────────────────────
echo [SETUP] Seeding database with demo data...
python backend/app/db/seed.py
if errorlevel 1 ( echo [WARNING] DB seed had an issue - it may already be seeded. )
echo [OK] Database ready.

:: ── 8. Install frontend dependencies ──────────────────────────
echo [SETUP] Installing frontend Node.js dependencies...
cd frontend
call npm install --silent
if errorlevel 1 ( echo [ERROR] npm install failed. & cd .. & pause & exit /b 1 )
cd ..
echo [OK] Frontend dependencies installed.

echo.
echo  ============================================
echo   Setup complete!  Starting RazorShield AI...
echo  ============================================
echo.
echo   Backend  →  http://localhost:8000
echo   API Docs →  http://localhost:8000/docs
echo   Frontend →  http://localhost:5173
echo.
echo   Press Ctrl+C in each window to stop.
echo.

:: ── 9. Launch backend in new window ───────────────────────────
start "RazorShield Backend" cmd /k "call .venv\Scripts\activate.bat && uvicorn backend.app.main:app --reload --port 8000"

:: ── 10. Launch frontend in new window ─────────────────────────
timeout /t 3 >nul
start "RazorShield Frontend" cmd /k "cd frontend && npm run dev"

echo [DONE] Both servers are starting in separate windows.
echo        Open http://localhost:5173 in your browser once they finish loading.
pause
