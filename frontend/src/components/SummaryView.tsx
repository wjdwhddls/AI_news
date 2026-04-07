import { StyleSheet, Text, View } from "react-native";
import { PaperSummary } from "../types";
import { colors } from "../theme";

interface Props {
  summary: PaperSummary;
}

export default function SummaryView({ summary }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerIcon}>AI</Text>
        <Text style={styles.headerText}>AI 요약</Text>
      </View>

      <Text style={styles.oneLine}>{summary.one_line}</Text>

      <Text style={styles.sectionTitle}>핵심 기여점</Text>
      {summary.key_contributions.map((item, i) => (
        <View key={i} style={styles.bulletRow}>
          <Text style={styles.bullet}>-</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>방법론</Text>
      <Text style={styles.body}>{summary.methodology}</Text>

      <Text style={styles.sectionTitle}>주요 결과</Text>
      <Text style={styles.body}>{summary.results}</Text>

      <Text style={styles.sectionTitle}>쉬운 설명</Text>
      <Text style={styles.body}>{summary.easy_explanation}</Text>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          AI가 생성한 요약입니다. 정확하지 않을 수 있으니 원문을 확인해 주세요.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.summary.background,
    borderWidth: 1,
    borderColor: colors.summary.border,
    borderRadius: 16,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  headerIcon: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.background,
    backgroundColor: colors.primary,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
  headerText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  oneLine: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  body: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 21,
  },
  bulletRow: {
    flexDirection: "row",
    paddingLeft: 4,
    marginBottom: 4,
  },
  bullet: {
    fontSize: 14,
    color: colors.primary,
    marginRight: 8,
    lineHeight: 21,
  },
  bulletText: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 21,
    flex: 1,
  },
  disclaimer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.summary.border,
  },
  disclaimerText: {
    fontSize: 11,
    color: colors.textMuted,
    fontStyle: "italic",
  },
});
