import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  hasSearchCriteria,
  HEAT_PRESETS,
  searchRecipes,
  TOOL_PRESETS,
  type Recipe,
  type SearchFilters,
} from "../../lib/api-recipe";
import { searchUsers } from "../../lib/api-user";
import { useAuth } from "../../context/AuthContext";
import { RecipeCard } from "../../components/RecipeCard";
import { Avatar } from "../../components/Avatar";
import { colors } from "../../theme";

const DEBOUNCE_MS = 300;

type User = { user_id: number; username: string; avatar_url: string | null };
type Results = { recipes: Recipe[]; users: User[] };

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function Chips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((value) => {
        const isSelected = selected.includes(value);
        return (
          <Pressable key={value} style={[styles.chip, isSelected && styles.chipSelected]} onPress={() => onToggle(value)}>
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{value}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Search() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return <SearchScreen key={q ?? ""} initialQuery={q ?? ""} />;
}

function SearchScreen({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const { token } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [heat, setHeat] = useState<string[]>([]);
  const [onlyMyTools, setOnlyMyTools] = useState(false);
  const [myTools, setMyTools] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(!initialQuery);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const filters: SearchFilters = useMemo(
    () => ({ q: query.trim(), heat, tools: onlyMyTools ? myTools : null }),
    [query, heat, onlyMyTools, myTools]
  );
  const active = hasSearchCriteria(filters);
  const shown = active ? results : null;
  const filterCount = heat.length + (onlyMyTools ? 1 : 0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setIsLoading(true);
      setError("");
      Promise.all([
        searchRecipes(filters, token).then((res) => res.data),
        filters.q ? searchUsers(filters.q).then((res) => res.data) : Promise.resolve<User[]>([]),
      ])
        .then(([recipes, users]) => !cancelled && setResults({ recipes, users }))
        .catch(() => !cancelled && setError("検索に失敗しました。"))
        .finally(() => !cancelled && setIsLoading(false));
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, filters, token]);

  return (
    <View style={styles.screen}>
      <View style={styles.searchRow}>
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
        <Pressable style={[styles.filterButton, showFilters && styles.filterButtonActive]} onPress={() => setShowFilters((v) => !v)}>
          <MaterialIcons name="tune" size={20} color={showFilters ? colors.linenCream : colors.roastedBean} />
          {filterCount > 0 ? <Text style={styles.filterCount}>{filterCount}</Text> : null}
        </Pressable>
      </View>

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {showFilters ? (
          <View style={styles.filters}>
            <Text style={styles.filterLabel}>熱源（どれかで作れる）</Text>
            <Chips options={HEAT_PRESETS} selected={heat} onToggle={(value) => setHeat((prev) => toggle(prev, value))} />
            <View style={styles.switchRow}>
              <Text style={styles.filterLabel}>持っている調理器具だけで作れる</Text>
              <Switch value={onlyMyTools} onValueChange={setOnlyMyTools} />
            </View>
            {onlyMyTools ? (
              <Chips options={TOOL_PRESETS} selected={myTools} onToggle={(value) => setMyTools((prev) => toggle(prev, value))} />
            ) : null}
          </View>
        ) : null}

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
        {error && active ? <Text style={styles.message}>{error}</Text> : null}

        {shown && shown.users.length > 0 ? (
          <View style={styles.users}>
            {shown.users.map((user) => (
              <Pressable key={user.user_id} style={styles.user} onPress={() => router.push(`/tabs/user/${user.username}`)}>
                <Avatar user={user} size={36} />
                <Text style={styles.userName}>{user.username}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {shown?.recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
        {shown && shown.recipes.length === 0 && shown.users.length === 0 && !isLoading ? (
          <Text style={styles.message}>条件に合うレシピは見つかりませんでした。</Text>
        ) : null}
        {!active ? <Text style={styles.message}>キーワードを入れるか、熱源・調理器具で絞り込んでください。</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 12,
    padding: 20,
    backgroundColor: colors.surface,
  },
  searchRow: {
    flexDirection: "row",
    gap: 8,
  },
  searchBox: {
    flex: 1,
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
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  filterButtonActive: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
  },
  filterCount: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    overflow: "hidden",
    textAlign: "center",
    fontSize: 11,
    color: colors.linenCream,
    backgroundColor: colors.dustyRose,
  },
  filters: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipSelected: {
    backgroundColor: colors.roastedBean,
    borderColor: colors.roastedBean,
  },
  chipText: {
    fontSize: 13,
    color: colors.onSurface,
  },
  chipTextSelected: {
    color: colors.linenCream,
  },
  results: {
    flex: 1,
  },
  resultList: {
    gap: 16,
    paddingBottom: 24,
  },
  users: {
    gap: 8,
  },
  user: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  userName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  message: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
