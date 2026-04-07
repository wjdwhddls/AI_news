import json
import logging
from datetime import datetime

import arxiv

logger = logging.getLogger(__name__)

ARXIV_CATEGORIES = ["cs.AI", "cs.LG", "cs.CL", "cs.CV"]


class ArxivService:
    def __init__(self, fetch_limit: int = 50):
        self.fetch_limit = fetch_limit
        self.client = arxiv.Client(
            page_size=fetch_limit,
            delay_seconds=3.0,
            num_retries=3,
        )

    def fetch_recent_papers(self, category: str | None = None) -> list[dict]:
        """arXiv에서 최신 AI/ML 논문을 가져옵니다."""
        if category:
            query = f"cat:{category}"
        else:
            query = " OR ".join(f"cat:{c}" for c in ARXIV_CATEGORIES)

        search = arxiv.Search(
            query=query,
            max_results=self.fetch_limit,
            sort_by=arxiv.SortCriterion.SubmittedDate,
            sort_order=arxiv.SortOrder.Descending,
        )

        results = []
        for result in self.client.results(search):
            arxiv_id = result.entry_id.split("/abs/")[-1]
            # 버전 번호 제거 (예: 2401.12345v1 -> 2401.12345)
            if "v" in arxiv_id:
                arxiv_id = arxiv_id.rsplit("v", 1)[0]

            results.append(
                {
                    "arxiv_id": arxiv_id,
                    "title": result.title.replace("\n", " ").strip(),
                    "authors": [a.name for a in result.authors],
                    "abstract": result.summary.replace("\n", " ").strip(),
                    "categories": list(result.categories),
                    "published_date": result.published,
                    "pdf_url": result.pdf_url,
                }
            )

        logger.info(f"arXiv에서 {len(results)}건 논문 수집 완료")
        return results
