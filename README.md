# AI Paper & News

AI 논문 수집/분석/요약 및 AI 뉴스 피드 앱

## 구조

```
backend/     FastAPI + Celery + PostgreSQL + Redis
frontend/    Expo (React Native) + TypeScript
```

## 백엔드

### 요구사항
- Python 3.11+
- PostgreSQL 16
- Redis

### 설치 및 실행

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # API 키 설정

# DB 마이그레이션
alembic upgrade head

# 서버 실행
uvicorn app.main:app --reload

# Celery Worker + Beat
celery -A app.tasks.celery_app worker --loglevel=info
celery -A app.tasks.celery_app beat --loglevel=info
```

### 주요 API

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/papers/latest` | 최신 논문 목록 |
| GET | `/api/papers/{arxiv_id}` | 논문 상세 |
| GET | `/api/papers/{arxiv_id}/summary` | AI 요약 조회 |
| POST | `/api/papers/analyze` | arXiv URL 분석 요청 |
| POST | `/api/papers/refresh-citations` | 인용 데이터 갱신 |
| GET | `/api/news/feed` | 뉴스 피드 |
| GET | `/api/news/{news_id}` | 뉴스 상세 |
| POST | `/api/news/refresh` | 뉴스 수집 트리거 |
| GET | `/api/search/?q=` | 통합 검색 |

### 데이터 수집 스케줄 (Celery Beat)
- 논문: 6시간마다 (arXiv + Semantic Scholar 인용)
- 뉴스: 30분마다 (RSS 8개 소스)

## 프론트엔드

### 설치 및 실행

```bash
cd frontend
npm install
npx expo start
```

### 화면 구성
- **홈**: 논문/뉴스 탭, 카테고리 필터, 무한스크롤
- **논문 상세**: AI 요약, PDF 보기, 북마크
- **뉴스 상세**: WebView 원문 표시
- **검색**: 논문+뉴스 통합 검색
- **북마크**: 저장한 항목 관리

## 기술 스택

**백엔드**: FastAPI, SQLAlchemy, Celery, PostgreSQL, Redis, Anthropic Claude API, Semantic Scholar API

**프론트엔드**: Expo, React Native, TypeScript, React Navigation, Zustand, Axios
