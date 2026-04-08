import logging
from urllib.parse import urlparse

import fitz  # PyMuPDF
import httpx

logger = logging.getLogger(__name__)

ALLOWED_PDF_DOMAINS = {"arxiv.org", "export.arxiv.org", "cdn-aws.arxiv.org"}


def _validate_pdf_url(url: str) -> None:
    """PDF URL이 허용된 도메인인지 검증합니다."""
    parsed = urlparse(url)
    if parsed.hostname not in ALLOWED_PDF_DOMAINS:
        raise ValueError(f"허용되지 않은 도메인: {parsed.hostname}")


class PDFParser:
    @staticmethod
    def extract_text_from_url(pdf_url: str, max_pages: int = 10) -> str:
        """PDF URL에서 텍스트를 추출합니다. 최대 max_pages 페이지까지만 추출."""
        _validate_pdf_url(pdf_url)
        response = httpx.get(
            pdf_url,
            follow_redirects=True,
            timeout=60.0,
            headers={"User-Agent": "AI-News-Aggregator/1.0"},
        )
        response.raise_for_status()
        # 리다이렉트 후 최종 URL도 검증
        _validate_pdf_url(str(response.url))

        doc = fitz.open(stream=response.content, filetype="pdf")
        total_pages = len(doc)
        pages_to_read = min(total_pages, max_pages)
        text_parts = []
        for page_num in range(pages_to_read):
            page_text = doc[page_num].get_text()
            if page_text.strip():
                text_parts.append(page_text)
        doc.close()

        full_text = "\n\n".join(text_parts)
        logger.info(
            f"PDF 텍스트 추출 완료: {len(full_text)} chars from {pages_to_read}/{total_pages} pages"
        )
        return full_text
