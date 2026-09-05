#!/usr/bin/env bash
# RazorShield AI — One-click setup for macOS / Linux
set -e

RESET='\033[0m'; BOLD='\033[1m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'

banner() { echo -e "\n${BOLD}${CYAN}============================================${RESET}"; echo -e "${BOLD}${CYAN}  $1${RESET}"; echo -e "${BOLD}${CYAN}============================================${RESET}\n"; }
ok()     { echo -e "${GREEN}[OK]${RESET} $1"; }
info()   { echo -e "${YELLOW}[INFO]${RESET} $1"; }
fail()   { echo -e "${RED}[ERROR]${RESET} $1" >&2; exit 1; }

banner "RazorShield AI  |  One-Click Setup (macOS/Linux)"

# ── 1. Check Python ──────────────────────────────────────────────
PYTHON=$(command -v python3 || command -v python || true)
[ -z "$PYTHON" ] && fail "Python 3.10+ is required. Install from https://python.org"
PYVER=$($PYTHON --version 2>&1 | awk '{print $2}')
ok "Python $PYVER found."

# ── 2. Check Node ────────────────────────────────────────────────
command -v node >/dev/null 2>&1 || fail "Node.js 18+ is required. Install from https://nodejs.org"
NODEVER=$(node --version)
ok "Node.js $NODEVER found."

# ── 3. Virtual environment ───────────────────────────────────────
if [ ! -d ".venv" ]; then
    info "Creating Python virtual environment..."
    $PYTHON -m venv .venv
fi
source .venv/bin/activate
ok "Virtual environment ready."

# ── 4. Install backend dependencies ─────────────────────────────
info "Installing Python dependencies..."
pip install -r backend/requirements.txt -q || fail "pip install failed."
ok "Python dependencies installed."

# ── 5. Copy .env if missing ──────────────────────────────────────
if [ ! -f ".env" ]; then
    info "Creating .env from .env.example..."
    cp .env.example .env
    info "Edit .env to add your LLM API key if desired (LLM_PROVIDER=mock works out of the box)."
fi

# ── 6. ML model ──────────────────────────────────────────────────
if [ ! -f "ml/models/fraud_detector_xgb.joblib" ]; then
    info "ML model not found — training XGBoost model (~2 min)..."
    python ml/train.py || fail "ML training failed."
    ok "ML model trained and saved."
else
    ok "ML model artifact found."
fi

# ── 7. Seed database ─────────────────────────────────────────────
info "Seeding database with demo data..."
python backend/app/db/seed.py || info "DB seed warning (may already be seeded)."
ok "Database ready."

# ── 8. Frontend dependencies ─────────────────────────────────────
info "Installing frontend Node.js dependencies..."
(cd frontend && npm install --silent) || fail "npm install failed."
ok "Frontend dependencies installed."

banner "Setup complete! Starting RazorShield AI..."
echo -e "  ${BOLD}Backend${RESET}  →  http://localhost:8000"
echo -e "  ${BOLD}API Docs${RESET} →  http://localhost:8000/docs"
echo -e "  ${BOLD}Frontend${RESET} →  http://localhost:5173"
echo -e "\n  Press Ctrl+C to stop the servers.\n"

# ── 9. Launch both servers ────────────────────────────────────────
# Backend in background
uvicorn backend.app.main:app --reload --port 8000 &
BACKEND_PID=$!

# Small wait so backend starts first
sleep 3

# Frontend in foreground (Ctrl+C kills both)
trap "kill $BACKEND_PID 2>/dev/null; exit 0" INT
(cd frontend && npm run dev)
