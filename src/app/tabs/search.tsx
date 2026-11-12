import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { searchRecipes, type Recipe } from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { RecipeCard } from "../../components/RecipeCard";
import { colors } from "../../theme";

const DEBOUNCE_MS = 300;

export default function Search() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <SearchScreen key={q ?? ""} initialQuery={q ?? ""} />;
}

function SearchScreen({ initialQuery }: { initialQuery: string }) {
  const { token } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Recipe[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const trimmed = query.trim();
  const shownResults = trimmed ? results : null;

  const run = useCallback(
    (q: string, isCancelled: () => boolean) => {
      setIsLoading(true);
      setError("");
      searchRecipes(q, token)
        .then((res) => !isCancelled() && setResults(res.data))
        .catch(() => !isCancelled() && setError("検索に失敗しました。"))
        .finally(() => !isCancelled() && setIsLoading(false));
    },
    [token]
  );

  useEffect(() => {
    if (!trimmed) return;
    let cancelled = false;
    const timer = setTimeout(() => run(trimmed, () => cancelled), DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, run]);

  return (
    <View style={styles.screen}>
      <View style={styles.searchBox}>
        <MaterialIcons name="search" size={20} color={colors.outline} />
        <TextInput
          style={styles.searchInput}
          placeholder="レシピ名・材料・作者で検索"
          placeholderTextColor={colors.outline}
          value={query}
          onChangeText={setQuery}
          autoFocus={!initialQuery}
          returnKeyType="search"
        />
      </View>

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {isLoading && trimmed ? <ActivityIndicator color={colors.roastedBean} /> : null}
        {error && trimmed ? <Text style={styles.message}>{error}</Text> : null}
        {shownResults?.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
        {shownResults && shownResults.length === 0 && !isLoading ? (
          <Text style={styles.message}>「{trimmed}」に一致するレシピは見つかりませんでした。</Text>
        ) : null}
        {shownResults === null && !isLoading ? (
          <Text style={styles.message}>レシピ名・材料名・作者名で探せます。</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 16,
    padding: 20,
    backgroundColor: colors.surface,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    color: colors.onSurface,
  },
  results: {
    flex: 1,
  },
  resultList: {
    gap: 16,
  },
  message: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
