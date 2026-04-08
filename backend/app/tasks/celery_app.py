from celery import Celery
from celery.schedules import crontab

from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "ai_news",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Seoul",
    enable_utc=True,
    worker_prefetch_multiplier=1,
    task_acks_late=True,
    broker_connection_retry_on_startup=True,
    imports=[
        "app.tasks.fetch_papers",
        "app.tasks.fetch_news",
        "app.tasks.generate_summary",
    ],
)

celery_app.conf.beat_schedule = {
    "fetch-papers-every-6h": {
        "task": "app.tasks.fetch_papers.fetch_and_enrich_papers",
        "schedule": crontab(minute=0, hour="*/6"),
    },
    "fetch-news-every-30m": {
        "task": "app.tasks.fetch_news.fetch_all_news",
        "schedule": crontab(minute="*/30"),
    },
    "summarize-pending-every-1h": {
        "task": "app.tasks.generate_summary.summarize_pending_papers",
        "schedule": crontab(minute=0, hour="*"),
    },
}
