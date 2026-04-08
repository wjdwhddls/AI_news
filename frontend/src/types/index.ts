export interface Paper {
  id: string;
  arxiv_id: string;
  title: string;
  title_ko: string | null;
  authors: string[];
  abstract: string;
  abstract_ko: string | null;
  categories: string[];
  published_date: string;
  pdf_url: string;
  citation_count: number | null;
  influence_score: number | null;
  summary: PaperSummary | null;
  summary_status: SummaryStatus;
  created_at: string;
  updated_at: string;
}

export interface PaperSummary {
  one_line: string;
  key_contributions: string[];
  methodology: string;
  results: string;
  easy_explanation: string;
}

export type SummaryStatus = "pending" | "processing" | "completed" | "failed";

export interface News {
  id: string;
  title: string;
  title_ko: string | null;
  summary: string | null;
  source_name: string;
  source_url: string;
  trust_tier: TrustTier;
  published_date: string | null;
  image_url: string | null;
  created_at: string;
}

export type TrustTier =
  | "tier_1_primary"
  | "tier_2_academic"
  | "tier_3_verified_media";

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface SearchResponse {
  papers?: Paper[];
  news?: News[];
}
