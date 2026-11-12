import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  clampServings,
  countFilters,
  EMPTY_FILTERS,
  filtersFromParams,
  filtersFromSetup,
  hasSameSetup,
  hasSearchCriteria,
  HEAT_PRESETS,
  searchRecipes,
  TOOL_PRESETS,
  type Recipe,
  type SearchFilters,
  type SearchParams,
} from "../../lib/api-recipe";
import { getKitchens, searchUsers, type Kitchen, type UserSummary } from "../../lib/api-user";
import { useAuth } from "../../context/AuthContext";
import { RecipeCard } from "../../components/RecipeCard";
import { Avatar } from "../../components/Avatar";
import { SearchBar } from "../../components/SearchBar";
import { TagInput } from "../../components/TagInput";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { colors } from "../../theme";

const DEBOUNCE_MS = 300;
const DEFAULT_SERVINGS = 2;

type Results = { recipes: Recipe[]; users: UserSummary[] };

export default function Search() {
  const params = useLocalSearchParams<SearchParams & { filters?: string }>();
  return <SearchScreen key={JSON.stringify(params)} initial={filtersFromParams(params)} openFilters={params.filters === "1"} />;
}

function SearchScreen({ initial, openFilters }: { initial: SearchFilters; openFilters: boolean }) {
  const router = useRouter();
  const { token } = useAuth();
  const [filters, setFilters] = useState(initial);
  const [showFilters, setShowFilters] = useState(openFilters || countFilters(initial) > 0);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchKitchens = useMemo(() => (token ? () => getKitchens(token).then((res) => res.data) : null), [token]);
  const { data: kitchens } = useFocusedRequest(fetchKitchens);
  const activeKitchen = kitchens?.find((kitchen) => hasSameSetup(filtersFromSetup(kitchen), filters)) ?? null;

  const active = hasSearchCriteria(filters);
  const shown = active ? results : null;

  function update(patch: Partial<SearchFilters>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function selectKitchen(kitchen: Kitchen) {
    setFilters((prev) => (kitchen.id === activeKitchen?.id ? { ...EMPTY_FILTERS, q: prev.q } : filtersFromSetup(kitchen, prev.q)));
    setShowFilters(true);
  }

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setIsLoading(true);
      setError("");
      const q = filters.q.trim();
      Promise.all([
        searchRecipes(filters, token).then((res) => res.data),
        q ? searchUsers(q).then((res) => res.data) : Promise.resolve<UserSummary[]>([]),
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
      <SearchBar
        query={filters.q}
        onChangeQuery={(q) => update({ q })}
        kitchens={token ? kitchens : null}
        activeKitchenId={activeKitchen?.id ?? null}
        onSelectKitchen={selectKitchen}
        filterCount={countFilters(filters)}
        filtersOpen={showFilters}
        onPressFilters={() => setShowFilters((visible) => !visible)}
        autoFocus={!active}
      />

      <ScrollView style={styles.results} contentContainerStyle={styles.resultList} keyboardShouldPersistTaps="handled">
        {showFilters ? (
          <View style={styles.filters}>
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>{activeKitchen ? `「${activeKitchen.name}」の条件` : "絞り込み"}</Text>
              {countFilters(filters) > 0 ? (
                <Pressable onPress={() => setFilters((prev) => ({ ...EMPTY_FILTERS, q: prev.q }))}>
                  <Text style={styles.link}>すべて解除</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.servingsRow}>
              <Text style={styles.filterLabel}>人数（合うものを先に）</Text>
              {filters.servings === null ? (
                <Pressable style={styles.servingsAny} onPress={() => update({ servings: DEFAULT_SERVINGS })}>
                  <Text style={styles.servingsAnyText}>指定なし</Text>
                  <MaterialIcons name="add" size={14} color={colors.roastedBean} />
                </Pressable>
              ) : (
                <View style={styles.stepper}>
                  <Pressable
                    style={styles.stepperButton}
                    onPress={() => update({ servings: filters.servings! > 1 ? clampServings(filters.servings! - 1) : null })}
                  >
                    <MaterialIcons name="remove" size={14} color={colors.roastedBean} />
                  </Pressable>
                  <Text style={styles.stepperText}>{filters.servings}人分</Text>
                  <Pressable style={styles.stepperButton} onPress={() => update({ servings: clampServings(filters.servings! + 1) })}>
                    <MaterialIcons name="add" size={14} color={colors.roastedBean} />
                  </Pressable>
                  <Pressable onPress={() => update({ servings: null })}>
                    <Text style={styles.link}>指定しない</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <Text style={styles.filterLabel}>熱源（どれかで作れる）</Text>
            <TagInput
              kind="heat"
              presets={HEAT_PRESETS}
              selected={filters.heat}
              onChange={(heat) => update({ heat })}
              placeholder="熱源を入力"
            />

            <View style={styles.switchRow}>
              <Text style={styles.filterLabel}>持っている調理器具だけで作れる</Text>
              <Switch value={filters.tools !== null} onValueChange={(on) => update({ tools: on ? [] : null })} />
            </View>
            {filters.tools !== null ? (
              <TagInput
                kind="tool"
                presets={TOOL_PRESETS}
                selected={filters.tools}
                onChange={(tools) => update({ tools })}
                placeholder="持っている器具を入力"
              />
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
        {!active ? <Text style={styles.message}>キーワードを入れるか、マイキッチンを選ぶか、条件で絞り込んでください。</Text> : null}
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
  filters: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceContainerLow,
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  link: {
    fontSize: 12,
    color: colors.dustyRose,
  },
  servingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  servingsAny: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  servingsAnyText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepperButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperText: {
    fontSize: 14,
    color: colors.onSurface,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
