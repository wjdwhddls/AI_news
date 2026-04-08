import { create } from "zustand";
import { News } from "../types";
import { getNewsFeed } from "../api/client";

interface NewsStore {
  news: News[];
  page: number;
  total: number;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  tier: string | undefined;
  setTier: (tier: string | undefined) => void;
  fetchFeed: () => Promise<void>;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useNewsStore = create<NewsStore>((set, get) => ({
  news: [],
  page: 1,
  total: 0,
  loading: false,
  refreshing: false,
  error: null,
  tier: undefined,

  setTier: (tier) => {
    set({ tier, news: [], page: 1, total: 0, error: null });
    get().fetchFeed();
  },

  fetchFeed: async () => {
    const { loading, tier } = get();
    if (loading) return;
    set({ loading: true, error: null });
    try {
      const data = await getNewsFeed({ tier, page: 1, limit: 20 });
      set({ news: data.items, page: 1, total: data.total });
    } catch (e) {
      console.error("Failed to fetch news:", e);
      set({ error: "뉴스를 불러오는데 실패했습니다" });
    } finally {
      set({ loading: false });
    }
  },

  loadMore: async () => {
    const { loading, news, total, page, tier } = get();
    if (loading || news.length >= total) return;
    set({ loading: true });
    try {
      const nextPage = page + 1;
      const data = await getNewsFeed({ tier, page: nextPage, limit: 20 });
      set({ news: [...news, ...data.items], page: nextPage });
    } catch (e) {
      console.error("Failed to load more news:", e);
    } finally {
      set({ loading: false });
    }
  },

  refresh: async () => {
    set({ refreshing: true, error: null });
    const { tier } = get();
    try {
      const data = await getNewsFeed({ tier, page: 1, limit: 20 });
      set({ news: data.items, page: 1, total: data.total });
    } catch (e) {
      console.error("Failed to refresh news:", e);
      set({ error: "뉴스를 불러오는데 실패했습니다" });
    } finally {
      set({ refreshing: false });
    }
  },
}));
