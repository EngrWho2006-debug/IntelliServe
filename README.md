# IntelliServe AI

AI-powered customer service and business intelligence platform.

## Team Structure & Monorepo Layout

```text
IntelliServe/
├── backend/       # Member 2: FastAPI + SQLAlchemy + PostgreSQL/SQLite REST API
├── frontend/      # Member 1: React (Vite) + Tailwind CSS + Recharts dashboard
└── ai_modules/    # Members 3 & 4: ML models, NLP pipelines, and RAG chatbot
    ├── query_classifier/
    ├── sentiment_analysis/
    ├── fraud_detection/
    └── document_processing/
```

## Quick Start (Backend)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env

# Seed sample data (creates tables & populates dashboard records)
python -m app.seed

# Run development server
uvicorn app.main:app --reload --port 8000
```

API documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/health`

## Quick Start (Frontend)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser and sign in with the seeded admin credentials below (or click **Use Demo** on the login page).

## Default Seeded Admin Account

- **Email:** `admin@intelliserve.ai`
- **Password:** `Admin@123`

> Change credentials and `JWT_SECRET_KEY` before deploying to production.

## Switching from SQLite to PostgreSQL

1. Create a PostgreSQL database named `intelliserve`.
2. In `backend/.env`, comment out the SQLite URL and uncomment:
   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/intelliserve
   ```
3. Re-run `python -m app.seed` and start `uvicorn`.

## API Endpoints

| Area | Method | Path | Description |
| --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Service status check |
| Auth | `POST` | `/api/auth/register` | Register a new user |
| Auth | `POST` | `/api/auth/login` | Login and obtain JWT token |
| Auth | `GET` | `/api/auth/me` | Get authenticated user profile |
| AI (Stub) | `POST` | `/api/chat` | Customer support chat (saves history) |
| AI (Stub) | `POST` | `/api/classify-query` | Classify customer query |
| AI (Stub) | `POST` | `/api/sentiment` | Analyze customer feedback sentiment |
| AI (Stub) | `POST` | `/api/fraud-detection` | Score transaction fraud risk |
| AI (Stub) | `POST` | `/api/documents/upload` | Upload and parse invoice/document |
| Data | `GET` | `/api/queries` | List classified customer queries |
| Data | `GET` | `/api/feedback` | List feedback entries |
| Data | `GET` | `/api/transactions` | List scored transactions |
| Data | `GET` | `/api/documents` | List processed documents |
| Data | `GET` | `/api/chat/{session_id}` | List messages for a chat session |
| Analytics | `GET` | `/api/analytics/overview` | Aggregated DB metrics & breakdowns |
| Analytics | `GET` | `/api/insights` | Rule-based business recommendations |

## Plugging In Real AI Models

See [`ai_modules/README.md`](./ai_modules/README.md) for the exact Python function signatures expected by `backend/app/routers/ai_routes.py`.
