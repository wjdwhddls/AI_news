import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PaperSummary(BaseModel):
    one_line: str
    key_contributions: list[str]
    methodology: str
    results: str
    easy_explanation: str


class PaperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    arxiv_id: str
    title: str
    title_ko: str | None = None
    authors: list[str]
    abstract: str
    abstract_ko: str | None = None
    categories: list[str]
    published_date: datetime
    pdf_url: str
    citation_count: int | None = None
    influence_score: float | None = None
    summary: dict | None = None
    summary_status: str
    created_at: datetime
    updated_at: datetime


class PaperListResponse(BaseModel):
    items: list[PaperResponse]
    total: int
    page: int
    limit: int


class AnalyzeRequest(BaseModel):
    arxiv_url: str
