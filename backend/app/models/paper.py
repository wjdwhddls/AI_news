import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SummaryStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class Paper(Base):
    __tablename__ = "papers"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    arxiv_id: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    title: Mapped[str] = mapped_column(Text)
    authors: Mapped[list] = mapped_column(JSON)  # ["Author1", "Author2", ...]
    abstract: Mapped[str] = mapped_column(Text)
    categories: Mapped[list] = mapped_column(JSON)  # ["cs.AI", "cs.LG"]
    published_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    pdf_url: Mapped[str] = mapped_column(Text)

    citation_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    influence_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    title_ko: Mapped[str | None] = mapped_column(Text, nullable=True)
    abstract_ko: Mapped[str | None] = mapped_column(Text, nullable=True)

    summary: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    summary_status: Mapped[SummaryStatus] = mapped_column(
        Enum(SummaryStatus), default=SummaryStatus.PENDING
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
