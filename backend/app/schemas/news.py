import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NewsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    title_ko: str | None = None
    summary: str | None = None
    source_name: str
    source_url: str
    trust_tier: str
    published_date: datetime | None = None
    image_url: str | None = None
    created_at: datetime


class NewsListResponse(BaseModel):
    items: list[NewsResponse]
    total: int
    page: int
    limit: int
