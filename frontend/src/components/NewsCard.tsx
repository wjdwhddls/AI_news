import { Pressable, StyleSheet, Text, View } from "react-native";
import { News } from "../types";
import { colors } from "../theme";
import TrustBadge from "./TrustBadge";
import { useBookmarkStore } from "../stores/useBookmarkStore";

interface Props {
  item: News;
  onPress: () => void;
}

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "방금";
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}일 전`;
  return `${Math.floor(days / 30)}개월 전`;
}

export default function NewsCard({ item, onPress }: Props) {
  const { toggleNews, isNewsBookmarked } = useBookmarkStore();
  const bookmarked = isNewsBookmarked(item.id);

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.sourceRow}>
          <Text style={styles.sourceName}>{item.source_name}</Text>
          <TrustBadge tier={item.trust_tier} />
        </View>
        <Pressable onPress={() => toggleNews(item)} hitSlop={8}>
          <Text style={styles.bookmark}>{bookmarked ? "\u2605" : "\u2606"}</Text>
        </Pressable>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {item.title_ko ?? item.title}
      </Text>

      {item.summary && (
        <Text style={styles.summary} numberOfLines={3}>
          {item.summary}
        </Text>
      )}

      <Text style={styles.date}>{timeAgo(item.published_date)}</Text>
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
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  sourceName: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  bookmark: {
    fontSize: 20,
    color: colors.primary,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    lineHeight: 21,
    marginBottom: 6,
  },
  summary: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
    marginBottom: 8,
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
