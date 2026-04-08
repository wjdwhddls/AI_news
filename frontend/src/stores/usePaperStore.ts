import { create } from "zustand";
import { Paper } from "../types";
import { getLatestPapers } from "../api/client";

interface PaperStore {
  papers: Paper[];
  page: number;
  total: number;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  category: string | undefined;
  setCategory: (category: string | undefined) => void;
  fetchLatest: () => Promise<void>;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const usePaperStore = create<PaperStore>((set, get) => ({
  papers: [],
  page: 1,
  total: 0,
  loading: false,
  refreshing: false,
  error: null,
  category: undefined,

  setCategory: (category) => {
    set({ category, papers: [], page: 1, total: 0, error: null });
    get().fetchLatest();
  },

  fetchLatest: async () => {
    const { loading, category } = get();
    if (loading) return;
    set({ loading: true, error: null });
    try {
      const data = await getLatestPapers({ category, page: 1, limit: 20 });
      set({ papers: data.items, page: 1, total: data.total });
    } catch (e) {
      console.error("Failed to fetch papers:", e);
      set({ error: "논문을 불러오는데 실패했습니다" });
    } finally {
      set({ loading: false });
    }
  },

  loadMore: async () => {
    const { loading, papers, total, page, category } = get();
    if (loading || papers.length >= total) return;
    set({ loading: true });
    try {
      const nextPage = page + 1;
      const data = await getLatestPapers({
        category,
        page: nextPage,
        limit: 20,
      });
      set({ papers: [...papers, ...data.items], page: nextPage });
    } catch (e) {
      console.error("Failed to load more papers:", e);
    } finally {
      set({ loading: false });
    }
  },

  refresh: async () => {
    set({ refreshing: true, error: null });
    const { category } = get();
    try {
      const data = await getLatestPapers({ category, page: 1, limit: 20 });
      set({ papers: data.items, page: 1, total: data.total });
    } catch (e) {
      console.error("Failed to refresh papers:", e);
      set({ error: "논문을 불러오는데 실패했습니다" });
    } finally {
      set({ refreshing: false });
    }
  },
}));
