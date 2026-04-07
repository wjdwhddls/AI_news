import { useCallback, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { News, Paper } from "../types";
import { search } from "../api/client";
import { colors } from "../theme";
import PaperCard from "../components/PaperCard";
import NewsCard from "../components/NewsCard";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type ResultItem =
  | { type: "paper"; data: Paper }
  | { type: "news"; data: News }
  | { type: "header"; title: string };

export default function SearchScreen() {
  const nav = useNavigation<Nav>();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await search({ q, limit: 20 });
      const items: ResultItem[] = [];
      if (data.papers && data.papers.length > 0) {
        items.push({ type: "header", title: `논문 (${data.papers.length})` });
        data.papers.forEach((p) => items.push({ type: "paper", data: p }));
      }
      if (data.news && data.news.length > 0) {
        items.push({ type: "header", title: `뉴스 (${data.news.length})` });
        data.news.forEach((n) => items.push({ type: "news", data: n }));
      }
      setResults(items);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [query]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>검색</Text>
      </View>

      <View style={styles.searchBar}>
        <TextInput
          style={styles.input}
          placeholder="논문, 뉴스 검색..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
      </View>

      <FlatList
        data={results}
        keyExtractor={(item, i) =>
          item.type === "header"
            ? `h-${item.title}`
            : item.type === "paper"
              ? item.data.arxiv_id
              : (item.data as News).id
        }
        renderItem={({ item }) => {
          if (item.type === "header") {
            return <Text style={styles.sectionHeader}>{item.title}</Text>;
          }
          if (item.type === "paper") {
            return (
              <PaperCard
                paper={item.data}
                onPress={() =>
                  nav.navigate("PaperDetail", {
                    arxivId: item.data.arxiv_id,
                  })
                }
              />
            );
          }
          return (
            <NewsCard
              item={item.data}
              onPress={() =>
                nav.navigate("NewsDetail", {
                  newsId: item.data.id,
                  sourceUrl: item.data.source_url,
                })
              }
            />
          );
        }}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          searched && !loading ? (
            <Text style={styles.empty}>검색 결과가 없습니다</Text>
          ) : null
        }
      />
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
  searchBar: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  list: {
    paddingBottom: 20,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  empty: {
    textAlign: "center",
    color: colors.textMuted,
    marginTop: 40,
    fontSize: 14,
  },
});
