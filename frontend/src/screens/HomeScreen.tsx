import { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { colors } from "../theme";
import { usePaperStore } from "../stores/usePaperStore";
import { useNewsStore } from "../stores/useNewsStore";
import PaperCard from "../components/PaperCard";
import NewsCard from "../components/NewsCard";
import LoadingSpinner from "../components/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Tab = "papers" | "news";

const CATEGORIES = [
  { key: undefined, label: "전체" },
  { key: "cs.AI", label: "ML" },
  { key: "cs.CL", label: "NLP" },
  { key: "cs.CV", label: "CV" },
] as const;

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const [tab, setTab] = useState<Tab>("papers");
  const paperStore = usePaperStore();
  const newsStore = useNewsStore();

  useEffect(() => {
    paperStore.fetchLatest();
    newsStore.fetchFeed();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.logo}>AI News</Text>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, tab === "papers" && styles.tabActive]}
          onPress={() => setTab("papers")}
        >
          <Text
            style={[styles.tabText, tab === "papers" && styles.tabTextActive]}
          >
            논문
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === "news" && styles.tabActive]}
          onPress={() => setTab("news")}
        >
          <Text
            style={[styles.tabText, tab === "news" && styles.tabTextActive]}
          >
            뉴스
          </Text>
        </Pressable>
      </View>

      {tab === "papers" ? (
        <>
          {/* Category Filter */}
          <View style={styles.filterRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat.label}
                style={[
                  styles.filterChip,
                  paperStore.category === cat.key && styles.filterChipActive,
                ]}
                onPress={() => paperStore.setCategory(cat.key)}
              >
                <Text
                  style={[
                    styles.filterText,
                    paperStore.category === cat.key && styles.filterTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {paperStore.loading && paperStore.papers.length === 0 ? (
            <LoadingSpinner />
          ) : (
            <FlatList
              data={paperStore.papers}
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
              onEndReached={paperStore.loadMore}
              onEndReachedThreshold={0.5}
              refreshing={paperStore.refreshing}
              onRefresh={paperStore.refresh}
              ListEmptyComponent={
                <Text style={styles.empty}>논문이 없습니다</Text>
              }
            />
          )}
        </>
      ) : (
        <>
          {newsStore.loading && newsStore.news.length === 0 ? (
            <LoadingSpinner />
          ) : (
            <FlatList
              data={newsStore.news}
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
              onEndReached={newsStore.loadMore}
              onEndReachedThreshold={0.5}
              refreshing={newsStore.refreshing}
              onRefresh={newsStore.refresh}
              ListEmptyComponent={
                <Text style={styles.empty}>뉴스가 없습니다</Text>
              }
            />
          )}
        </>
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
  logo: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.primary,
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary + "1A",
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: "500",
  },
  filterTextActive: {
    color: colors.primary,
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
