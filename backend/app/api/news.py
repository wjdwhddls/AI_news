import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.news import News, TrustTier
from app.schemas.news import NewsListResponse, NewsResponse
from app.tasks.fetch_news import fetch_all_news

router = APIRouter(prefix="/api/news", tags=["news"])


@router.get("/feed", response_model=NewsListResponse)
async def get_news_feed(
    tier: str | None = None,
    source: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(News).order_by(News.published_date.desc().nullslast())
    if tier:
        query = query.where(News.trust_tier == tier)
    if source:
        query = query.where(News.source_name == source)

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query) or 0

    results = await db.execute(query.offset((page - 1) * limit).limit(limit))
    news_items = results.scalars().all()

    return NewsListResponse(items=news_items, total=total, page=page, limit=limit)


@router.get("/{news_id}", response_model=NewsResponse)
async def get_news_detail(news_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(News).where(News.id == news_id))
    news = result.scalar_one_or_none()
    if not news:
        raise HTTPException(status_code=404, detail="News not found")
    return news


@router.post("/refresh")
async def refresh_news():
    """뉴스 수집 Celery 태스크를 수동으로 트리거합니다."""
    task = fetch_all_news.delay()
    return {"task_id": task.id, "status": "queued"}
