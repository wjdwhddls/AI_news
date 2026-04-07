from dataclasses import dataclass

from app.models.news import TrustTier


@dataclass(frozen=True)
class RSSSource:
    name: str
    feed_url: str
    trust_tier: TrustTier


RSS_SOURCES: list[RSSSource] = [
    # TIER_1_PRIMARY — AI 기업 공식 블로그
    RSSSource(
        "OpenAI Blog",
        "https://openai.com/blog/rss.xml",
        TrustTier.TIER_1_PRIMARY,
    ),
    RSSSource(
        "DeepMind Blog",
        "https://deepmind.google/blog/rss.xml",
        TrustTier.TIER_1_PRIMARY,
    ),
    RSSSource(
        "Google AI Blog",
        "https://blog.google/technology/ai/rss/",
        TrustTier.TIER_1_PRIMARY,
    ),
    RSSSource(
        "Meta Engineering ML",
        "https://engineering.fb.com/category/ml-applications/feed/",
        TrustTier.TIER_1_PRIMARY,
    ),
    RSSSource(
        "Microsoft Research Blog",
        "https://www.microsoft.com/en-us/research/feed/",
        TrustTier.TIER_1_PRIMARY,
    ),
    # TIER_2_ACADEMIC — 학술/기술 매체
    RSSSource(
        "MIT Technology Review",
        "https://www.technologyreview.com/feed/",
        TrustTier.TIER_2_ACADEMIC,
    ),
    # TIER_3_VERIFIED_MEDIA — 검증된 테크 미디어
    RSSSource(
        "IEEE Spectrum",
        "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss",
        TrustTier.TIER_3_VERIFIED_MEDIA,
    ),
    RSSSource(
        "VentureBeat AI",
        "https://venturebeat.com/category/ai/feed/",
        TrustTier.TIER_3_VERIFIED_MEDIA,
    ),
]


def get_all_sources() -> list[RSSSource]:
    return RSS_SOURCES


def get_sources_by_tier(tier: TrustTier) -> list[RSSSource]:
    return [s for s in RSS_SOURCES if s.trust_tier == tier]


def get_trust_tier(source_name: str) -> TrustTier | None:
    for s in RSS_SOURCES:
        if s.name == source_name:
            return s.trust_tier
    return None
