import logging

from app.services.news_service import NewsService
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="app.tasks.fetch_news.fetch_all_news")
def fetch_all_news():
    """모든 RSS 소스에서 뉴스를 수집합니다."""
    service = NewsService()
    result = service.collect_all_feeds()
    logger.info(f"뉴스 수집 태스크 완료: {result}")
    return result
