Fittrack AI

cd C:\Users\vinnu\OneDrive\Desktop\Fittrack
docker compose up -d

cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt


alembic upgrade head


1st terminal - uvicorn app.main:app --reload --host 0.0.0.0 --port 8000


Optional: Celery worker (plan generation, emails)
In a second terminal (same venv, backend/):
celery -A app.workers.celery_app worker --loglevel=info

For scheduled reminder emails, a third terminal:
celery -A app.workers.celery_app beat --loglevel=info



bca16914-cf3b-4446-a081-feebefdce36d



