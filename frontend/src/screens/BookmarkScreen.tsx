import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { colors } from "../theme";
import { useBookmarkStore } from "../stores/useBookmarkStore";
import PaperCard from "../components/PaperCard";
import NewsCard from "../components/NewsCard";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Tab = "papers" | "news";

export default function BookmarkScreen() {
  const nav = useNavigation<Nav>();
  const [tab, setTab] = useState<Tab>("papers");
  const { papers, news } = useBookmarkStore();

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>북마크</Text>
      </View>

      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, tab === "papers" && styles.tabActive]}
          onPress={() => setTab("papers")}
        >
          <Text
            style={[styles.tabText, tab === "papers" && styles.tabTextActive]}
          >
            논문 ({papers.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === "news" && styles.tabActive]}
          onPress={() => setTab("news")}
        >
          <Text
            style={[styles.tabText, tab === "news" && styles.tabTextActive]}
          >
            뉴스 ({news.length})
          </Text>
        </Pressable>
      </View>

      {tab === "papers" ? (
        <FlatList
          data={papers}
          keyExtractor={(item) => item.arxiv_id}
          renderItem={({ item }) => (
            <PaperCard
              paper={item}
              onPress={() =>
                nav.navigate("PaperDetail", { arxivId: item.arxiv_id })
              }
            />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>저장한 논문이 없습니다</Text>
          }
        />
      ) : (
        <FlatList
          data={news}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NewsCard
              item={item}
              onPress={() =>
                nav.navigate("NewsDetail", {
                  newsId: item.id,
                  sourceUrl: item.source_url,
                })
              }
            />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>저장한 뉴스가 없습니다</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  tabs: {
    flexDirection: "row",
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textMuted,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  list: {
    paddingTop: 4,
    paddingBottom: 20,
  },
  empty: {
    textAlign: "center",
    color: colors.textMuted,
    marginTop: 40,
    fontSize: 14,
  },
});
