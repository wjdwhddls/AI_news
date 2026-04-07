import asyncio
import logging
import time

import httpx
from sqlalchemy import select

from app.config import get_settings
from app.database import SyncSessionLocal
from app.models.paper import Paper

logger = logging.getLogger(__name__)

BATCH_ENDPOINT = "https://api.semanticscholar.org/graph/v1/paper/batch"
BATCH_SIZE = 500
RATE_LIMIT_DELAY = 0.5
MAX_RETRIES = 3
RETRY_BACKOFF = 2.0


class SemanticScholarService:
    def __init__(self):
        settings = get_settings()
        self.api_key = settings.SEMANTIC_SCHOLAR_API_KEY
        self._headers = {}
        if self.api_key:
            self._headers["x-api-key"] = self.api_key

    def update_all_citation_data(self) -> dict[str, int]:
        """모든 논문의 인용 데이터를 업데이트합니다 (citation_count가 NULL인 논문 대상)."""
        with SyncSessionLocal() as session:
            papers = self._fetch_papers_needing_update(session)
            if not papers:
                logger.info("업데이트할 논문이 없습니다")
                return {"updated": 0, "not_found": 0, "total": 0}

            arxiv_ids = [p.arxiv_id for p in papers]
            logger.info(f"Semantic Scholar에서 {len(arxiv_ids)}건 논문 인용 데이터 조회 시작")

            citation_data = self._batch_fetch_citations(arxiv_ids)
            updated, not_found = self._update_papers_in_db(session, papers, citation_data)
            session.commit()

            result = {"updated": updated, "not_found": not_found, "total": len(papers)}
            logger.info(f"인용 데이터 업데이트 완료: {result}")
            return result

    async def update_all_citation_data_async(self) -> dict[str, int]:
        """FastAPI 엔드포인트용 async 래퍼."""
        return await asyncio.to_thread(self.update_all_citation_data)

    def _fetch_papers_needing_update(self, session) -> list[Paper]:
        stmt = select(Paper).where(Paper.citation_count.is_(None))
        return list(session.execute(stmt).scalars().all())

    def _batch_fetch_citations(self, arxiv_ids: list[str]) -> dict[str, dict]:
        paper_ids = [f"ARXIV:{aid}" for aid in arxiv_ids]
        result = {}

        for i in range(0, len(paper_ids), BATCH_SIZE):
            chunk = paper_ids[i : i + BATCH_SIZE]
            chunk_arxiv_ids = arxiv_ids[i : i + BATCH_SIZE]

            responses = self._call_batch_api(chunk)

            for arxiv_id, resp in zip(chunk_arxiv_ids, responses):
                if resp is not None:
                    result[arxiv_id] = {
                        "citationCount": resp.get("citationCount"),
                        "influentialCitationCount": resp.get("influentialCitationCount"),
                    }

            if i + BATCH_SIZE < len(paper_ids):
                time.sleep(RATE_LIMIT_DELAY)

        return result

    def _call_batch_api(self, paper_ids: list[str]) -> list[dict | None]:
        for attempt in range(MAX_RETRIES):
            try:
                with httpx.Client(timeout=30.0) as client:
                    response = client.post(
                        BATCH_ENDPOINT,
                        params={"fields": "citationCount,influentialCitationCount"},
                        json={"ids": paper_ids},
                        headers=self._headers,
                    )

                if response.status_code == 200:
                    data = response.json()
                    if len(data) != len(paper_ids):
                        logger.error(
                            f"응답 길이 불일치: 요청 {len(paper_ids)}건, 응답 {len(data)}건"
                        )
                        return [None] * len(paper_ids)
                    return data

                if response.status_code == 429:
                    retry_after = float(response.headers.get("Retry-After", 5))
                    logger.warning(f"Rate limit 도달, {retry_after}초 대기 후 재시도")
                    time.sleep(retry_after)
                    continue

                if response.status_code >= 500:
                    wait = RETRY_BACKOFF ** (attempt + 1)
                    logger.warning(
                        f"서버 오류 {response.status_code}, {wait}초 후 재시도 ({attempt + 1}/{MAX_RETRIES})"
                    )
                    time.sleep(wait)
                    continue

                logger.error(f"API 오류 {response.status_code}: {response.text}")
                return [None] * len(paper_ids)

            except httpx.TimeoutException:
                wait = RETRY_BACKOFF ** (attempt + 1)
                logger.warning(f"타임아웃, {wait}초 후 재시도 ({attempt + 1}/{MAX_RETRIES})")
                time.sleep(wait)
            except httpx.HTTPError as e:
                logger.error(f"HTTP 오류: {e}")
                return [None] * len(paper_ids)

        logger.error(f"최대 재시도 횟수 초과 ({MAX_RETRIES}회)")
        return [None] * len(paper_ids)

    def _update_papers_in_db(
        self, session, papers: list[Paper], citation_data: dict[str, dict]
    ) -> tuple[int, int]:
        updated = 0
        not_found = 0

        for paper in papers:
            data = citation_data.get(paper.arxiv_id)
            if data is not None:
                paper.citation_count = data["citationCount"] or 0
                influence = data["influentialCitationCount"]
                paper.influence_score = float(influence) if influence is not None else None
                updated += 1
            else:
                not_found += 1

        session.flush()
        return updated, not_found
