import logging

from sqlalchemy import select

from app.database import SyncSessionLocal
from app.models.paper import Paper, SummaryStatus
from app.services.pdf_parser import PDFParser
from app.services.summarizer import SummarizerService
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(
    name="app.tasks.generate_summary.summarize_paper",
    rate_limit="10/m",
)
def summarize_paper(arxiv_id: str):
    """단일 논문의 AI 요약을 생성합니다."""
    with SyncSessionLocal() as session:
        paper = session.scalar(select(Paper).where(Paper.arxiv_id == arxiv_id))
        if not paper:
            logger.error(f"논문을 찾을 수 없음: {arxiv_id}")
            return {"status": "error", "reason": "paper_not_found"}

        if paper.summary_status == SummaryStatus.COMPLETED:
            logger.info(f"이미 요약 완료됨: {arxiv_id}")
            return {"status": "already_completed"}

        paper.summary_status = SummaryStatus.PROCESSING
        session.commit()

        try:
            # PDF에서 본문 텍스트 추출
            full_text = None
            try:
                full_text = PDFParser.extract_text_from_url(paper.pdf_url)
            except Exception:
                logger.warning(f"PDF 추출 실패, abstract로 요약 진행: {arxiv_id}")

            # Claude API로 요약 생성
            summarizer = SummarizerService()
            summary = summarizer.summarize_paper(
                title=paper.title,
                abstract=paper.abstract,
                full_text=full_text,
            )

            paper.title_ko = summary.pop("title_ko", None)
            paper.abstract_ko = summary.pop("abstract_ko", None)
            paper.summary = summary
            paper.summary_status = SummaryStatus.COMPLETED
            session.commit()
            logger.info(f"논문 요약 완료: {arxiv_id}")
            return {"status": "completed", "arxiv_id": arxiv_id}

        except Exception:
            logger.exception(f"요약 생성 실패: {arxiv_id}")
            paper.summary_status = SummaryStatus.FAILED
            session.commit()
            return {"status": "failed", "arxiv_id": arxiv_id}


@celery_app.task(name="app.tasks.generate_summary.summarize_pending_papers")
def summarize_pending_papers():
    """PENDING 상태인 모든 논문의 요약을 생성합니다."""
    with SyncSessionLocal() as session:
        papers = (
            session.execute(
                select(Paper.arxiv_id).where(
                    Paper.summary_status == SummaryStatus.PENDING
                )
            )
            .scalars()
            .all()
        )

    queued = 0
    for arxiv_id in papers:
        summarize_paper.delay(arxiv_id)
        queued += 1

    logger.info(f"요약 태스크 {queued}건 큐에 추가")
    return {"queued": queued}
