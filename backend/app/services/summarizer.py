import json
import logging

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

SUMMARY_PROMPT = """다음 논문의 내용을 분석하고 아래 형식으로 요약해주세요.
반드시 한국어로 작성해주세요.

논문 제목: {title}
초록: {abstract}
{full_text_section}

반드시 아래 JSON 형식으로만 응답해주세요. 다른 텍스트는 포함하지 마세요:
{{
  "title_ko": "논문 제목의 자연스러운 한국어 번역",
  "abstract_ko": "초록 전체를 자연스러운 한국어로 번역",
  "one_line": "한 줄로 요약 (트위터 수준의 간결한 문장)",
  "key_contributions": ["핵심 기여점 1", "핵심 기여점 2", "핵심 기여점 3"],
  "methodology": "사용된 방법론에 대한 설명",
  "results": "주요 실험 결과와 수치",
  "easy_explanation": "AI를 처음 배우는 사람도 이해할 수 있는 쉬운 설명 (비유 사용)"
}}"""


class SummarizerService:
    def __init__(self):
        settings = get_settings()
        self.base_url = settings.OLLAMA_BASE_URL
        self.model = settings.OLLAMA_MODEL

    def summarize_paper(
        self, title: str, abstract: str, full_text: str | None = None
    ) -> dict:
        """논문을 분석하고 구조화된 한국어 요약을 생성합니다."""
        full_text_section = ""
        if full_text:
            truncated = full_text[:30000]
            full_text_section = f"본문 (일부):\n{truncated}"

        prompt = SUMMARY_PROMPT.format(
            title=title,
            abstract=abstract,
            full_text_section=full_text_section,
        )

        response = httpx.post(
            f"{self.base_url}/api/chat",
            json={
                "model": self.model,
                "messages": [{"role": "user", "content": prompt}],
                "stream": False,
                "options": {"temperature": 0.3},
            },
            timeout=300.0,
        )
        response.raise_for_status()

        response_text = response.json()["message"]["content"].strip()

        # JSON 블록이 ```json ... ``` 로 감싸져 있을 수 있음
        if response_text.startswith("```"):
            lines = response_text.split("\n")
            response_text = "\n".join(lines[1:-1])

        summary = json.loads(response_text)

        required_keys = {
            "title_ko",
            "abstract_ko",
            "one_line",
            "key_contributions",
            "methodology",
            "results",
            "easy_explanation",
        }
        if not required_keys.issubset(summary.keys()):
            missing = required_keys - summary.keys()
            raise ValueError(f"요약에 필수 필드 누락: {missing}")

        logger.info(f"논문 요약 생성 완료: {title[:50]}")
        return summary
