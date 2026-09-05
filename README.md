# RazorShield AI 🛡️

> **AI-Powered Transaction Fraud Detection, Risk Scoring, Autonomous Investigation, and Bounded Response Platform for Merchants.**
>
> *Built for the Razorpay AI Risk Manager Buildathon Track.*

---

## 📌 Notice
*This platform is an independent demonstration of modern AI risk management architectures. It uses realistic synthetic transaction data and does NOT claim to be Razorpay's actual internal production risk engine.*

---

## ⚡ Quick Start — Run in 1 Command

### Prerequisites
Make sure you have these installed first:

| Dependency | Version | Download |
|:---|:---|:---|
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |

> **Docker alternative:** If you have Docker, skip to the [Docker Setup](#-docker-setup) section below — zero dependencies needed.

---

### 🪟 Windows

```bat
git clone https://github.com/YOUR_USERNAME/razorshield-ai.git
cd razorshield-ai
setup.bat
```

Double-click `setup.bat` or run it in a terminal. It will:
1. Create a Python virtual environment
2. Install all backend dependencies
3. Copy `.env.example` → `.env`
4. Check / train the ML model if missing
5. Seed the database with demo data
6. Install frontend dependencies
7. **Launch both backend and frontend automatically**

### 🍎 macOS / 🐧 Linux

```bash
git clone https://github.com/YOUR_USERNAME/razorshield-ai.git
cd razorshield-ai
chmod +x setup.sh
./setup.sh
```

Once running, open **http://localhost:5173** in your browser.

| Service | URL |
|:---|:---|
| 🌐 Frontend Dashboard | http://localhost:5173 |
| ⚡ Backend API | http://localhost:8000 |
| 📖 API Swagger Docs | http://localhost:8000/docs |

---

## 🐳 Docker Setup

Run the **entire full-stack platform** (PostgreSQL + FastAPI + React Nginx) with zero local setup:

```bash
git clone https://github.com/YOUR_USERNAME/razorshield-ai.git
cd razorshield-ai
cp .env.example .env
docker-compose up --build
```

| Service | URL |
|:---|:---|
| 🌐 Frontend Dashboard | http://localhost:3000 |
| ⚡ Backend API | http://localhost:8000 |
| 📖 API Swagger Docs | http://localhost:8000/docs |

---

## 🔑 Environment Variables

Configuration lives in `.env`. The defaults work out of the box — only change them if you want to enable a real LLM provider.

```env
# AI Investigation Agent — 'mock' works without any API key
LLM_PROVIDER=mock           # Options: mock | openai | anthropic | gemini
LLM_API_KEY=                # Your API key (leave blank for mock)
LLM_MODEL_NAME=gpt-4o-mini

# Database (SQLite by default; Docker uses PostgreSQL automatically)
DATABASE_URL=sqlite:///./razorshield.db
```

---

## 🚀 Problem & Solution

### The Problem
Modern digital payment gateways face sophisticated attacks including **account takeovers (ATO)**, **velocity card testing**, **impossible travel anomalies**, and **stolen credential stuffing**. Traditional rule-only engines suffer from high false positive rates (declining legitimate loyal buyers), while raw unconstrained LLMs are non-deterministic, slow, and unsafe for financial gateways.

### The RazorShield AI Solution
RazorShield AI unites high-performance **Machine Learning (XGBoost Classifier trained on 55,000+ behavioral patterns)** with an **Autonomous AI Investigation Agent operating through strictly bounded security tools**. Every decision is explainable with structured evidence and produces one of four deterministic actions:
- `APPROVE` (Low Risk < 30)
- `REVIEW` (Medium Risk 30–69)
- `REQUEST VERIFICATION` (High Risk 70–89 • Step-Up 2FA/OTP)
- `BLOCK` (Critical Risk 90–100 • Requires explicit confirmation)

---

## 🏛 System Architecture

```mermaid
graph TD
    A[React + TypeScript + Vite Frontend] -->|REST API| B[FastAPI Backend]
    B --> C[Risk Engine]
    B --> D[AI Investigation Agent]
    
    C -->|Feature Extraction & Inference| E[XGBoost ML Model Artifact]
    C -->|Rule Signals & Thresholds| F[Structured Evidence Engine]
    
    D -->|Bounded Read-Only Tools| G[Agent Tools Registry]
    G --> H[(PostgreSQL / SQLite DB)]
    
    C --> H
    D -->|Synthesized Decision & Trace| H
```

---

## 💻 Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Recharts, Axios, React Router v6, Lucide Icons
- **Backend**: Python 3.11, FastAPI, Pydantic v2, SQLAlchemy, SQLite & PostgreSQL
- **Machine Learning**: scikit-learn, XGBoost, pandas, NumPy, joblib
- **AI Agent**: Pluggable provider abstraction (mock / OpenAI / Anthropic / Gemini)
- **Testing**: Pytest (Backend & ML)
- **Deployment**: Docker, Docker Compose, Nginx

---

## 📊 ML Model Performance

| Metric | Score |
|:---|:---|
| Precision | 96.60% |
| Recall | 98.14% |
| F1 Score | 0.9736 |
| ROC-AUC | 0.9997 |
| False Positive Rate | 0.17% |

---

## 🌟 Primary Demo Scenario

1. Open **Risk Simulator** (`/simulator`)
2. Click **Showcase Demo Preset** (pre-fills a suspicious transaction)
3. Click **Analyze Transaction** → Risk Score `94 / 100`, Level `CRITICAL`, Recommendation `BLOCK`
4. Click **Investigate with AI Agent** → Watch 6 sequential tool phases execute in real-time

---

## 🤖 AI Investigation Agent Tools

| Tool | Scope |
|:---|:---|
| `get_transaction(id)` | Read-only transaction payload |
| `get_customer_history(id)` | Read-only spending averages & account age |
| `get_recent_transactions(id)` | Last 5 customer transactions |
| `get_device_history(id)` | Hardware binding registry lookup |
| `calculate_velocity(id)` | 1-hour & 24-hour frequency analysis |
| `get_risk_assessment(id)` | ML score & structured signals |
| `request_verification(id)` | Triggers 2FA step-up challenge |
| `flag_transaction(id)` | Routes to manual merchant review |

---

## 🛠 Manual Setup (Without the Setup Script)

<details>
<summary>Click to expand manual instructions</summary>

### Backend
```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r backend/requirements.txt
cp .env.example .env

python ml/train.py                     # Train ML model (~2 min)
python backend/app/db/seed.py          # Seed demo data

uvicorn backend.app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

</details>

---

## 🧪 Testing

```bash
# Activate venv first, then:
pytest backend/tests/ -v
```

---

## 🔒 Security Practices
- **Parameterized Queries**: All DB interactions use SQLAlchemy ORM
- **Pluggable Secrets**: All sensitive config via `.env`
- **Zero Exposed Prompts**: Agent operates via structured tool payloads only
- **Bounded Destruction**: `BLOCK` actions require explicit merchant confirmation dialog

---

## 📁 Project Structure

```
razorshield-ai/
├── backend/             # FastAPI backend
│   ├── app/
│   │   ├── agents/      # AI Investigation Agent
│   │   ├── api/         # REST endpoints
│   │   ├── db/          # Models, seed data
│   │   ├── services/    # Risk Engine
│   │   └── main.py
│   └── requirements.txt
├── frontend/            # React + Vite + TypeScript
│   └── src/
├── ml/                  # ML pipeline
│   ├── models/          # Trained XGBoost artifact
│   ├── artifacts/       # Model metadata
│   └── train.py
├── docker-compose.yml
├── .env.example         # ← Copy this to .env
├── setup.bat            # ← Windows one-click setup
└── setup.sh             # ← macOS/Linux one-click setup
```
