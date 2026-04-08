import { Pressable, StyleSheet, Text, View } from "react-native";
import { Paper } from "../types";
import { colors } from "../theme";
import CategoryTag from "./CategoryTag";
import { useBookmarkStore } from "../stores/useBookmarkStore";

interface Props {
  paper: Paper;
  onPress: () => void;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default function PaperCard({ paper, onPress }: Props) {
  const { togglePaper, isPaperBookmarked } = useBookmarkStore();
  const bookmarked = isPaperBookmarked(paper.arxiv_id);

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.categories}>
          {paper.categories.slice(0, 3).map((cat) => (
            <CategoryTag key={cat} category={cat} />
          ))}
        </View>
        <Pressable onPress={() => togglePaper(paper)} hitSlop={8}>
          <Text style={styles.bookmark}>{bookmarked ? "\u2605" : "\u2606"}</Text>
        </Pressable>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {paper.title_ko ?? paper.title}
      </Text>

      <Text style={styles.authors} numberOfLines={1}>
        {paper.authors.slice(0, 3).join(", ")}
        {paper.authors.length > 3 ? ` +${paper.authors.length - 3}` : ""}
      </Text>

      <Text style={styles.abstract} numberOfLines={3}>
        {paper.abstract_ko ?? paper.abstract}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.date}>{formatDate(paper.published_date)}</Text>
        {paper.citation_count != null && paper.citation_count > 0 && (
          <Text style={styles.citations}>
            {paper.citation_count} citations
          </Text>
        )}
        {paper.summary_status === "completed" && (
          <View style={styles.summaryBadge}>
            <Text style={styles.summaryBadgeText}>AI 요약</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  categories: {
    flexDirection: "row",
    flex: 1,
  },
  bookmark: {
    fontSize: 20,
    color: colors.primary,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: 6,
  },
  authors: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  abstract: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
    marginBottom: 10,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
  citations: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  summaryBadge: {
    backgroundColor: colors.summary.background,
    borderWidth: 1,
    borderColor: colors.summary.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  summaryBadgeText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: "600",
  },
});
