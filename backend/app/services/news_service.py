import json
import logging
import time

import httpx
import trafilatura
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.config import get_settings
from app.database import SyncSessionLocal
from app.models.news import News, TrustTier
from app.utils.rss_parser import ParsedEntry, parse_feed, validate_feed_url
from app.utils.trust_rating import RSSSource, get_all_sources

logger = logging.getLogger(__name__)

SUMMARY_MIN_LENGTH = 50

NEWS_SUMMARY_PROMPT = """다음 기사의 내용을 분석해주세요.

기사 제목: {title}
기사 본문:
{content}

반드시 아래 JSON 형식으로만 응답해주세요. 다른 텍스트는 포함하지 마세요:
{{
  "title_ko": "기사 제목의 자연스러운 한국어 번역",
  "summary": "핵심 내용과 의미를 포함한 2-3줄 한국어 요약"
}}"""


class NewsService:
    def __init__(self):
        settings = get_settings()
        self.base_url = settings.OLLAMA_BASE_URL
        self.model = settings.OLLAMA_MODEL

    # === 메인 진입점 ===

    def collect_all_feeds(self) -> dict[str, int]:
        """모든 RSS 소스에서 뉴스를 수집합니다."""
        sources = get_all_sources()
        totals = {"total_new": 0, "total_skipped": 0, "errors": 0}

        for source in sources:
            try:
                result = self.collect_single_feed(source)
                totals["total_new"] += result["new"]
                totals["total_skipped"] += result["skipped"]
                totals["errors"] += result["errors"]
            except Exception:
                logger.exception(f"피드 수집 실패: {source.name}")
                totals["errors"] += 1

        logger.info(f"뉴스 수집 완료: {totals}")
        return totals

    def collect_single_feed(self, source: RSSSource) -> dict[str, int]:
        """단일 RSS 소스에서 뉴스를 수집합니다."""
        stats = {"new": 0, "skipped": 0, "errors": 0}

        entries = parse_feed(source.feed_url)
        logger.info(f"{source.name}: {len(entries)}건 피드 항목 파싱")

        with SyncSessionLocal() as session:
            for entry in entries:
                try:
                    inserted = self._process_entry(entry, source, session)
                    if inserted:
                        stats["new"] += 1
                    else:
                        stats["skipped"] += 1
                except Exception:
                    logger.exception(f"항목 처리 오류: {entry.title}")
                    stats["errors"] += 1
            session.commit()

        return stats

    # === 피드 항목 처리 ===

    def _process_entry(
        self, entry: ParsedEntry, source: RSSSource, session
    ) -> bool:
        """단일 피드 항목을 처리합니다. 새로 삽입되면 True를 반환합니다."""
        if self._entry_exists(entry.link, session):
            return False

        summary = None
        title_ko = None

        if self._is_summary_sufficient(entry.summary):
            summary = entry.summary
        else:
            result = self._fetch_and_summarize(entry)
            if result:
                summary = result["summary"]
                title_ko = result.get("title_ko")

        savepoint = session.begin_nested()
        try:
            self._create_news_record(entry, source, summary, title_ko, session)
            savepoint.commit()
            return True
        except IntegrityError:
            savepoint.rollback()
            logger.debug(f"중복 감지 (race condition): {entry.link}")
            return False

    def _is_summary_sufficient(self, summary: str | None) -> bool:
        return summary is not None and len(summary) >= SUMMARY_MIN_LENGTH

    # === 콘텐츠 추출 + LLM 요약 ===

    def _fetch_and_summarize(self, entry: ParsedEntry) -> dict | None:
        """기사 본문을 추출하고 LLM으로 요약합니다."""
        content = self._extract_article_content(entry.link)
        if not content:
            return None

        return self._generate_summary(entry.title, content)

    def _extract_article_content(self, url: str) -> str | None:
        """trafilatura로 기사 본문을 추출합니다."""
        try:
            response = httpx.get(
                url,
                headers={"User-Agent": "AI-News-Aggregator/1.0"},
                timeout=15.0,
                follow_redirects=True,
            )
            response.raise_for_status()
            text = trafilatura.extract(response.text)
            if text and len(text) >= 100:
                return text[:5000]
            return None
        except Exception:
            logger.warning(f"기사 본문 추출 실패: {url}")
            return None

    def _generate_summary(self, title: str, content: str) -> dict | None:
        """Ollama로 한국어 요약을 생성합니다."""
        try:
            prompt = NEWS_SUMMARY_PROMPT.format(title=title, content=content)
            response = httpx.post(
                f"{self.base_url}/api/chat",
                json={
                    "model": self.model,
                    "messages": [{"role": "user", "content": prompt}],
                    "stream": False,
                    "options": {"temperature": 0.3},
                },
                timeout=120.0,
            )
            response.raise_for_status()

            response_text = response.json()["message"]["content"].strip()

            # JSON 블록이 ```json ... ``` 로 감싸져 있을 수 있음
            if response_text.startswith("```"):
                lines = response_text.split("\n")
                response_text = "\n".join(lines[1:-1])

            result = json.loads(response_text)
            logger.info(f"뉴스 요약 생성 완료: {title[:50]}")
            time.sleep(1.0)
            return result
        except Exception:
            logger.exception(f"요약 생성 실패: {title[:50]}")
            return {"summary": content[:200]}

    # === DB 헬퍼 ===

    def _entry_exists(self, source_url: str, session) -> bool:
        stmt = select(News.id).where(News.source_url == source_url)
        return session.scalar(stmt) is not None

    def _create_news_record(
        self,
        entry: ParsedEntry,
        source: RSSSource,
        summary: str | None,
        title_ko: str | None,
        session,
    ) -> News:
        news = News(
            title=entry.title,
            title_ko=title_ko,
            summary=summary,
            source_name=source.name,
            source_url=entry.link,
            trust_tier=source.trust_tier,
            published_date=entry.published_date,
            image_url=entry.image_url,
        )
        session.add(news)
        return news

    # === 검증 ===

    def validate_all_sources(self) -> dict[str, bool]:
        """모든 RSS 소스 URL의 유효성을 검증합니다."""
        results = {}
        for source in get_all_sources():
            is_valid = validate_feed_url(source.feed_url)
            results[source.name] = is_valid
            status = "OK" if is_valid else "FAIL"
            level = logging.INFO if is_valid else logging.WARNING
            logger.log(level, f"[{status}] {source.name}: {source.feed_url}")
        return results
