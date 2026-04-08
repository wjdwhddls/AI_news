import asyncio
import re

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, literal, select
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.paper import Paper, SummaryStatus
from app.schemas.paper import AnalyzeRequest, PaperListResponse, PaperResponse
from app.tasks.generate_summary import summarize_paper

router = APIRouter(prefix="/api/papers", tags=["papers"])


@router.get("/latest", response_model=PaperListResponse)
async def get_latest_papers(
    category: str | None = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    query = select(Paper).order_by(Paper.published_date.desc())
    if category:
        if not re.match(r'^[a-zA-Z]{1,10}\.[A-Z]{2,4}$', category):
            raise HTTPException(status_code=400, detail="Invalid category format")
        query = query.where(
            Paper.categories.cast(JSONB).op("@>")(
                literal(f'["{category}"]').cast(JSONB)
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query) or 0

    results = await db.execute(query.offset((page - 1) * limit).limit(limit))
    papers = results.scalars().all()

    return PaperListResponse(items=papers, total=total, page=page, limit=limit)


@router.get("/{arxiv_id}", response_model=PaperResponse)
async def get_paper(arxiv_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Paper).where(Paper.arxiv_id == arxiv_id))
    paper = result.scalar_one_or_none()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    return paper


@router.get("/{arxiv_id}/summary")
async def get_paper_summary(arxiv_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Paper).where(Paper.arxiv_id == arxiv_id))
    paper = result.scalar_one_or_none()
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    if paper.summary_status == SummaryStatus.PENDING:
        paper.summary_status = SummaryStatus.PROCESSING
        await db.commit()
        summarize_paper.delay(arxiv_id)

    return {
        "arxiv_id": paper.arxiv_id,
        "summary": paper.summary,
        "summary_status": paper.summary_status,
    }


@router.post("/analyze")
async def analyze_paper(req: AnalyzeRequest, db: AsyncSession = Depends(get_db)):
    arxiv_id = req.arxiv_url.rstrip("/").split("/")[-1]
    # 버전 번호 제거
    if "v" in arxiv_id:
        arxiv_id = arxiv_id.rsplit("v", 1)[0]

    result = await db.execute(select(Paper).where(Paper.arxiv_id == arxiv_id))
    paper = result.scalar_one_or_none()

    if paper:
        if paper.summary_status == SummaryStatus.PENDING:
            paper.summary_status = SummaryStatus.PROCESSING
            await db.commit()
            summarize_paper.delay(arxiv_id)
        return {"arxiv_id": paper.arxiv_id, "status": paper.summary_status}

    # arXiv에서 논문을 가져와서 DB에 저장
    from app.services.arxiv_service import ArxivService

    arxiv_service = ArxivService(fetch_limit=1)

    def _fetch():
        import arxiv as arxiv_lib

        search = arxiv_lib.Search(id_list=[arxiv_id])
        results = list(arxiv_service.client.results(search))
        if not results:
            return None
        r = results[0]
        return {
            "arxiv_id": arxiv_id,
            "title": r.title.replace("\n", " ").strip(),
            "authors": [a.name for a in r.authors],
            "abstract": r.summary.replace("\n", " ").strip(),
            "categories": list(r.categories),
            "published_date": r.published,
            "pdf_url": r.pdf_url,
        }

    paper_data = await asyncio.to_thread(_fetch)
    if not paper_data:
        raise HTTPException(status_code=404, detail="arXiv paper not found")

    new_paper = Paper(**paper_data)
    db.add(new_paper)
    await db.commit()

    summarize_paper.delay(arxiv_id)
    return {"arxiv_id": arxiv_id, "status": "queued"}


@router.post("/refresh-citations")
async def refresh_citations():
    """Semantic Scholar 인용 데이터를 갱신합니다."""
    from app.services.semantic_service import SemanticScholarService

    service = SemanticScholarService()
    result = await service.update_all_citation_data_async()
    return result
