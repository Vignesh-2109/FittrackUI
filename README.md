# FitTrack AI

Personal fitness tracking with a Next.js frontend and FastAPI backend. Product requirements live in [`FitTrack_PRD.md`](./FitTrack_PRD.md). Cursor agent rules live in [`.cursor/rules/fittrack-ai.mdc`](./.cursor/rules/fittrack-ai.mdc).

## Architecture

```
┌─────────────────────┐         HTTPS / REST         ┌─────────────────────┐
│  Next.js (Vercel)   │ ───────────────────────────► │ FastAPI (Railway)   │
│  frontend/          │      NEXT_PUBLIC_API_URL     │  backend/           │
└─────────────────────┘                              └──────────┬──────────┘
                                                                  │
                                                    ┌─────────────▼─────────────┐
                                                    │ PostgreSQL 15 + Redis 7   │
                                                    │ (local: docker-compose)   │
                                                    └───────────────────────────┘
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Docker Desktop (for Postgres + Redis)

## Local development

### 1. Start Postgres and Redis

From the repository root:

```bash
docker compose up -d
```

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env   # Windows; use cp on Unix — adjust secrets for real use
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check: [http://localhost:8000/health](http://localhost:8000/health) should return `{"status":"ok"}`.

### 3. Frontend (Next.js)

```bash
cd frontend
copy .env.local.example .env.local   # Windows; cp on Unix
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The home page calls the backend health endpoint via `lib/api.ts`.

## Environment variables

| Location | File | Purpose |
|----------|------|---------|
| Backend | `backend/.env` (from `.env.example`) | `DATABASE_URL`, `REDIS_URL`, JWT, OpenAI, Resend, `FRONTEND_URL` |
| Frontend | `frontend/.env.local` (from `.env.local.example`) | `NEXT_PUBLIC_API_URL`, NextAuth, Google OAuth |

Never commit real `.env` or `.env.local` files.

## Database migrations

After Phase 1 models exist:

```bash
cd backend
alembic revision --autogenerate -m "describe_change"
alembic upgrade head
```

Migrations are **not** applied automatically on app startup.

## Celery (later phases)

```bash
cd backend
celery -A app.workers.celery_app worker --loglevel=info
```

## GitHub repository

Create a remote repository named `fittrack-ai`, then from this folder:

```bash
git remote add origin https://github.com/<you>/fittrack-ai.git
git push -u origin main
```

## Deployment (summary)

- Frontend: Vercel — set env vars from `frontend/.env.local.example`.
- Backend + worker + Redis + DB: Railway — set env vars from `backend/.env.example`, run `alembic upgrade head` on deploy.

See **Section 10** of `FitTrack_PRD.md` for the full deployment diagram.
