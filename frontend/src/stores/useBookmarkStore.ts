import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { News, Paper } from "../types";

interface BookmarkStore {
  papers: Paper[];
  news: News[];
  togglePaper: (paper: Paper) => void;
  toggleNews: (item: News) => void;
  isPaperBookmarked: (arxivId: string) => boolean;
  isNewsBookmarked: (newsId: string) => boolean;
}

export const useBookmarkStore = create<BookmarkStore>()(
  persist(
    (set, get) => ({
      papers: [],
      news: [],

      togglePaper: (paper) => {
        const { papers } = get();
        const exists = papers.some((p) => p.arxiv_id === paper.arxiv_id);
        if (exists) {
          set({ papers: papers.filter((p) => p.arxiv_id !== paper.arxiv_id) });
        } else {
          set({ papers: [paper, ...papers] });
        }
      },

      toggleNews: (item) => {
        const { news } = get();
        const exists = news.some((n) => n.id === item.id);
        if (exists) {
          set({ news: news.filter((n) => n.id !== item.id) });
        } else {
          set({ news: [item, ...news] });
        }
      },

      isPaperBookmarked: (arxivId) => {
        return get().papers.some((p) => p.arxiv_id === arxivId);
      },

      isNewsBookmarked: (newsId) => {
        return get().news.some((n) => n.id === newsId);
      },
    }),
    {
      name: "bookmarks",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
