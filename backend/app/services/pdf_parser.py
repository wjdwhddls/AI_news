import logging

import fitz  # PyMuPDF
import httpx

logger = logging.getLogger(__name__)


class PDFParser:
    @staticmethod
    def extract_text_from_url(pdf_url: str, max_pages: int = 10) -> str:
        """PDF URL에서 텍스트를 추출합니다. 최대 max_pages 페이지까지만 추출."""
        response = httpx.get(pdf_url, follow_redirects=True, timeout=60.0)
        response.raise_for_status()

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
