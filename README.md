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
- Docker Desktop (for Postgres, Redis, pgAdmin, Adminer)

## Local development

### Local URLs (after `docker compose up -d`)

| Service    | URL                     | Notes |
|------------|-------------------------|--------|
| PostgreSQL | `localhost:5432`      | User / password / DB: `fittrack` / `fittrack` / `fittrack` |
| Redis      | `localhost:6379`      | No password in dev compose |
| **pgAdmin**| [http://localhost:5050](http://localhost:5050) | Login: `PGADMIN_EMAIL` / `PGADMIN_PASSWORD` (defaults below). Then add server (see below). |
| **Adminer**| [http://localhost:8080](http://localhost:8080) | System: **PostgreSQL**, Server: **`postgres`**, User / Password / DB: `fittrack` |

Default pgAdmin login (override with env vars when running compose):

- Email: `admin@example.com` (or whatever you set in `PGADMIN_EMAIL` / `.env`)
- Password: `fittrack` (or `PGADMIN_PASSWORD`)

**pgAdmin — connect to Postgres:** Right-click *Servers* → *Register* → *Server* → *Connection* tab:

- **Host name/address:** `postgres` (Docker service name, not `localhost`)
- **Port:** `5432`
- **Maintenance database:** `fittrack`
- **Username:** `fittrack`
- **Password:** `fittrack`

**Adminer:** On the login form use **Server** = `postgres` (required from inside Docker; `localhost` would point at the Adminer container itself).

### 1. Start Postgres, Redis, pgAdmin, Adminer

From the repository root:

```bash
docker compose up -d
```

Optional — copy [`docker-compose.env.example`](./docker-compose.env.example) to `.env` next to `docker-compose.yml` to override pgAdmin login (root `.env` is gitignored).

```bash
set PGADMIN_EMAIL=you@example.com
set PGADMIN_PASSWORD=your-secret
docker compose up -d
```

### 2. Run database migrations (Alembic)

From `backend/` with Postgres running. `DATABASE_URL` in `backend/.env` should match Docker, e.g. `postgresql://fittrack:fittrack@localhost:5432/fittrack`.

```bash
cd backend
# Windows: .\.venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic current          # optional: show current revision
alembic upgrade head     # apply all pending migrations
```

After `upgrade head`, refresh **pgAdmin** or **Adminer** to see tables (`users`, `profiles`, …).

New change after editing models (review generated files before applying):

```bash
alembic revision --autogenerate -m "describe_change"
alembic upgrade head
```

Rollback last migration (use with care):

```bash
alembic downgrade -1
```

Migrations are **not** applied automatically on app startup. More detail: [`backend/README.md`](./backend/README.md).

### 3. Backend (FastAPI)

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

### 4. Frontend (Next.js)

```bash
cd frontend
copy .env.local.example .env.local   # Windows; cp on Unix
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Sign in** / **Create account** for email/password auth; `/profiles` is protected by middleware.

## Environment variables

| Location | File | Purpose |
|----------|------|---------|
| Backend | `backend/.env` (from `.env.example`) | `DATABASE_URL`, `REDIS_URL`, **`JWT_SECRET`** (must match NextAuth secret), `JWT_*`, `FRONTEND_URL`, **`SAMBANOVA_API_KEY`** for AI features, optional **`RESEND_*`** for reminder emails, … |
| Frontend | `frontend/.env.local` (from `.env.local.example`) | **`NEXTAUTH_SECRET`** (same string as `JWT_SECRET`), `NEXTAUTH_URL`, `NEXT_PUBLIC_API_URL` |

For local email/password auth, set **`JWT_SECRET` and `NEXTAUTH_SECRET` to the same random string** (32+ characters). Google OAuth env vars are optional until you enable Google sign-in.

Never commit real `.env` or `.env.local` files.

## Celery worker (Phase 6)

Requires Redis (`docker compose up -d`), `SAMBANOVA_API_KEY` in `backend/.env`, and Postgres. From `backend/`:

```bash
celery -A app.workers.celery_app worker --loglevel=info
```

On Windows the worker uses the `solo` pool automatically (required — prefork fails with `Access is denied`).

Then use **Queue plan generation** on the onboarding plan step; the API enqueues `fittrack.generate_fitness_plan` and the worker writes `meal_plans` / `gym_schedules`.

## Celery Beat + Resend (Phase 10)

Optional second process for scheduled reminder emails (daily / weekly). Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `backend/.env`, run `alembic upgrade head` (adds `profiles.email_reminders_enabled`), then:

```bash
celery -A app.workers.celery_app beat --loglevel=info
```

Profile email toggles and a manual test send live at **`/profiles/{id}/settings`** and `POST /api/v1/profiles/{id}/email/test`. See [`backend/README.md`](./backend/README.md).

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
