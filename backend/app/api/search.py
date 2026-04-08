from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.news import News
from app.models.paper import Paper
from app.schemas.news import NewsResponse
from app.schemas.paper import PaperResponse

router = APIRouter(prefix="/api/search", tags=["search"])


def _escape_like(value: str) -> str:
    """LIKE 패턴 특수문자를 이스케이프합니다."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


@router.get("/")
async def search(
    q: str = Query(..., min_length=2),
    type: str = Query("all", pattern="^(all|paper|news)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    results: dict = {}
    offset = (page - 1) * limit
    safe_q = _escape_like(q)

    if type in ("all", "paper"):
        paper_query = (
            select(Paper)
            .where(
                or_(
                    Paper.title.ilike(f"%{safe_q}%", escape="\\"),
                    Paper.abstract.ilike(f"%{safe_q}%", escape="\\"),
                )
            )
            .order_by(Paper.published_date.desc())
            .offset(offset)
            .limit(limit)
        )
        paper_results = await db.execute(paper_query)
        results["papers"] = [
            PaperResponse.model_validate(p) for p in paper_results.scalars().all()
        ]

    if type in ("all", "news"):
        news_query = (
            select(News)
            .where(
                or_(
                    News.title.ilike(f"%{safe_q}%", escape="\\"),
                    News.summary.ilike(f"%{safe_q}%", escape="\\"),
                )
            )
            .order_by(News.published_date.desc().nullslast())
            .offset(offset)
            .limit(limit)
        )
        news_results = await db.execute(news_query)
        results["news"] = [
            NewsResponse.model_validate(n) for n in news_results.scalars().all()
        ]

    return results
