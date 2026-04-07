import logging
import re
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

import feedparser
import httpx

logger = logging.getLogger(__name__)

USER_AGENT = "AI-News-Aggregator/1.0 (+https://github.com/ai-news)"


@dataclass
class ParsedEntry:
    title: str
    link: str
    summary: str | None
    published_date: datetime | None
    image_url: str | None


def validate_feed_url(url: str, timeout: float = 10.0) -> bool:
    """RSS/Atom 피드 URL이 유효한지 검증합니다."""
    try:
        content = _fetch_feed_content(url, timeout=timeout)
        feed = feedparser.parse(content)
        return bool(feed.get("feed", {}).get("title"))
    except Exception:
        logger.warning(f"피드 URL 검증 실패: {url}")
        return False


def parse_feed(url: str, timeout: float = 15.0) -> list[ParsedEntry]:
    """RSS/Atom 피드를 파싱하여 ParsedEntry 리스트를 반환합니다."""
    try:
        content = _fetch_feed_content(url, timeout=timeout)
    except Exception:
        logger.warning(f"피드 fetch 실패: {url}")
        return []

    feed = feedparser.parse(content)
    entries: list[ParsedEntry] = []

    for entry in feed.entries:
        title = entry.get("title")
        link = entry.get("link")
        if not title or not link:
            continue

        entries.append(
            ParsedEntry(
                title=title.strip(),
                link=link.strip(),
                summary=_extract_summary(entry),
                published_date=_extract_published_date(entry),
                image_url=_extract_image_url(entry),
            )
        )

    logger.info(f"피드 파싱 완료: {url} ({len(entries)}건)")
    return entries


# --- Internal helpers ---


def _fetch_feed_content(url: str, timeout: float) -> str:
    """httpx로 피드 콘텐츠를 가져옵니다."""
    response = httpx.get(
        url,
        headers={"User-Agent": USER_AGENT},
        timeout=timeout,
        follow_redirects=True,
    )
    response.raise_for_status()
    return response.text


def _extract_summary(entry: dict) -> str | None:
    """피드 항목에서 요약 텍스트를 추출합니다. HTML 태그를 제거합니다."""
    raw = entry.get("summary") or entry.get("description") or ""
    text = _strip_html(raw).strip()
    return text if len(text) >= 20 else None


def _extract_published_date(entry: dict) -> datetime | None:
    """피드 항목에서 발행일을 추출합니다."""
    # feedparser가 파싱한 struct_time 사용
    for field in ("published_parsed", "updated_parsed"):
        parsed = entry.get(field)
        if parsed:
            try:
                dt = datetime(*parsed[:6], tzinfo=timezone.utc)
                return dt
            except Exception:
                continue

    # 원본 문자열에서 직접 파싱 시도
    for field in ("published", "updated"):
        raw = entry.get(field)
        if raw:
            try:
                return parsedate_to_datetime(raw)
            except Exception:
                continue

    return None


def _extract_image_url(entry: dict) -> str | None:
    """피드 항목에서 이미지 URL을 추출합니다."""
    # media_content
    media = entry.get("media_content", [])
    for m in media:
        if m.get("medium") == "image" or (m.get("type", "").startswith("image/")):
            return m.get("url")

    # media_thumbnail
    thumbnails = entry.get("media_thumbnail", [])
    if thumbnails:
        return thumbnails[0].get("url")

    # enclosures
    enclosures = entry.get("enclosures", [])
    for enc in enclosures:
        if enc.get("type", "").startswith("image/"):
            return enc.get("href") or enc.get("url")

    return None


def _strip_html(text: str) -> str:
    """HTML 태그를 제거합니다."""
    clean = re.sub(r"<[^>]+>", "", text)
    # 연속 공백 정리
    clean = re.sub(r"\s+", " ", clean)
    return clean
