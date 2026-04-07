import logging

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.database import SyncSessionLocal
from app.models.paper import Paper
from app.services.arxiv_service import ArxivService
from app.services.semantic_service import SemanticScholarService
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="app.tasks.fetch_papers.fetch_and_enrich_papers")
def fetch_and_enrich_papers():
    """arXiv에서 논문을 수집하고 Semantic Scholar 인용 데이터를 추가합니다."""
    arxiv_service = ArxivService()
    papers_data = arxiv_service.fetch_recent_papers()

    new_count = 0
    with SyncSessionLocal() as session:
        for data in papers_data:
            existing = session.scalar(
                select(Paper.id).where(Paper.arxiv_id == data["arxiv_id"])
            )
            if existing:
                continue

            savepoint = session.begin_nested()
            try:
                paper = Paper(**data)
                session.add(paper)
                savepoint.commit()
                new_count += 1
            except IntegrityError:
                savepoint.rollback()
        session.commit()

    logger.info(f"arXiv 논문 수집 완료: 신규 {new_count}건 / 전체 {len(papers_data)}건")

    # Semantic Scholar 인용 데이터 업데이트
    semantic_service = SemanticScholarService()
    citation_result = semantic_service.update_all_citation_data()
    logger.info(f"인용 데이터 업데이트: {citation_result}")

    return {"new_papers": new_count, "citations": citation_result}
