import axios from "axios";
import { News, PaginatedResponse, Paper, SearchResponse } from "../types";

const API_BASE_URL = __DEV__
  ? "http://192.168.0.9:8000"
  : "https://api.example.com";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Papers
export async function getLatestPapers(params: {
  category?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await api.get<PaginatedResponse<Paper>>(
    "/api/papers/latest",
    { params }
  );
  return data;
}

export async function getPaper(arxivId: string) {
  const { data } = await api.get<Paper>(`/api/papers/${arxivId}`);
  return data;
}

export async function getPaperSummary(arxivId: string) {
  const { data } = await api.get<{
    arxiv_id: string;
    summary: Paper["summary"];
    summary_status: Paper["summary_status"];
  }>(`/api/papers/${arxivId}/summary`);
  return data;
}

export async function analyzePaper(arxivUrl: string) {
  const { data } = await api.post<{ arxiv_id: string; status: string }>(
    "/api/papers/analyze",
    { arxiv_url: arxivUrl }
  );
  return data;
}

// News
export async function getNewsFeed(params: {
  tier?: string;
  source?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await api.get<PaginatedResponse<News>>("/api/news/feed", {
    params,
  });
  return data;
}

export async function getNewsDetail(newsId: string) {
  const { data } = await api.get<News>(`/api/news/${newsId}`);
  return data;
}

// Search
export async function search(params: {
  q: string;
  type?: "all" | "paper" | "news";
  page?: number;
  limit?: number;
}) {
  const { data } = await api.get<SearchResponse>("/api/search/", { params });
  return data;
}

export default api;
