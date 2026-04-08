import { useEffect, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { Paper } from "../types";
import { getPaper, getPaperSummary } from "../api/client";
import { colors } from "../theme";
import CategoryTag from "../components/CategoryTag";
import SummaryView from "../components/SummaryView";
import LoadingSpinner from "../components/LoadingSpinner";
import { useBookmarkStore } from "../stores/useBookmarkStore";

type Route = RouteProp<RootStackParamList, "PaperDetail">;

export default function PaperDetailScreen() {
  const { params } = useRoute<Route>();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { togglePaper, isPaperBookmarked } = useBookmarkStore();

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const data = await getPaper(params.arxivId);
        setPaper(data);
        // 요약이 pending이면 트리거
        if (data.summary_status === "pending") {
          const summaryData = await getPaperSummary(params.arxivId);
          if (summaryData.summary) {
            setPaper((prev) =>
              prev
                ? {
                    ...prev,
                    summary: summaryData.summary,
                    summary_status: summaryData.summary_status,
                  }
                : prev
            );
          }
        }
      } catch (e) {
        console.error("Failed to fetch paper:", e);
        setError("논문을 불러오는데 실패했습니다");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.arxivId]);

  if (loading) return <LoadingSpinner />;

  if (error || !paper) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error ?? "논문을 찾을 수 없습니다"}</Text>
        </View>
      </View>
    );
  }

  const bookmarked = isPaperBookmarked(paper.arxiv_id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Categories */}
      <View style={styles.categories}>
        {paper.categories.map((cat) => (
          <CategoryTag key={cat} category={cat} />
        ))}
      </View>

      {/* Title */}
      <Text style={styles.title}>{paper.title_ko ?? paper.title}</Text>

      {/* Authors */}
      <Text style={styles.authors}>{paper.authors.join(", ")}</Text>

      {/* Meta */}
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          {new Date(paper.published_date).toLocaleDateString("ko-KR")}
        </Text>
        {paper.citation_count != null && paper.citation_count > 0 && (
          <Text style={styles.metaText}>
            {paper.citation_count} citations
          </Text>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          style={styles.pdfButton}
          onPress={() => Linking.openURL(paper.pdf_url)}
        >
          <Text style={styles.pdfButtonText}>PDF 보기</Text>
        </Pressable>
        <Pressable
          style={styles.bookmarkButton}
          onPress={() => togglePaper(paper)}
        >
          <Text style={styles.bookmarkButtonText}>
            {bookmarked ? "\u2605 저장됨" : "\u2606 북마크"}
          </Text>
        </Pressable>
      </View>

      {/* Summary */}
      {paper.summary && paper.summary_status === "completed" ? (
        <View style={styles.section}>
          <SummaryView summary={paper.summary} />
        </View>
      ) : paper.summary_status === "processing" ? (
        <View style={styles.processingBox}>
          <Text style={styles.processingText}>AI 요약 생성 중...</Text>
        </View>
      ) : null}

      {/* Abstract */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>초록</Text>
        <Text style={styles.abstract}>{paper.abstract_ko ?? paper.abstract}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  categories: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
    lineHeight: 28,
    marginBottom: 10,
  },
  authors: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 10,
  },
  meta: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
  },
  metaText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  pdfButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  pdfButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  bookmarkButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  bookmarkButtonText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  abstract: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  processingBox: {
    backgroundColor: colors.summary.background,
    borderWidth: 1,
    borderColor: colors.summary.border,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  processingText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: "center",
  },
});
