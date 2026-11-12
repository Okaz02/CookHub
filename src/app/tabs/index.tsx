import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  EMPTY_FILTERS,
  feedHeadline,
  filtersFromSetup,
  filtersToParams,
  formatRelativeTime,
  getActiveRecipes,
  getFeed,
  getPopularRecipes,
  type FeedEvent,
  type Recipe,
  type SearchFilters,
} from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { Avatar } from "../../components/Avatar";
import { SearchBar } from "../../components/SearchBar";
import { getKitchens, type Kitchen } from "../../lib/api-user";
import { colors, textStyles } from "../../theme";

function RecipeRow({ title, hint, recipes, empty }: { title: string; hint: string; recipes: Recipe[]; empty: string }) {
  return (
    <View style={styles.section}>
      <View>
        <Text style={textStyles.h2Text}>{title}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} width={260} />
        ))}
      </ScrollView>
      {recipes.length === 0 ? <Text style={styles.empty}>{empty}</Text> : null}
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { token } = useAuth();
  const [query, setQuery] = useState("");

  const fetchHome = useCallback(
    () =>
      Promise.all([
        token ? getFeed(token).then((res) => res.data) : Promise.resolve<FeedEvent[]>([]),
        getActiveRecipes(token).then((res) => res.data),
        getPopularRecipes(token).then((res) => res.data),
        token ? getKitchens(token).then((res) => res.data) : Promise.resolve<Kitchen[]>([]),
      ]).then(([feed, active, popular, kitchens]) => ({ feed, active, popular, kitchens })),
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchHome);

  function openSearch(filters: SearchFilters, extra: { filters?: string } = {}) {
    router.push({ pathname: "/tabs/search", params: { ...filtersToParams(filters), ...extra } });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <SearchBar
        query={query}
        onChangeQuery={setQuery}
        onSubmit={() => query.trim() && openSearch({ ...EMPTY_FILTERS, q: query })}
        kitchens={token ? data?.kitchens : null}
        activeKitchenId={null}
        onSelectKitchen={(kitchen) => openSearch(filtersFromSetup(kitchen, query.trim()))}
        filterCount={0}
        onPressFilters={() => openSearch({ ...EMPTY_FILTERS, q: query }, { filters: "1" })}
      />

      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}

      {data ? (
        <>
          <View style={styles.section}>
            <Text style={textStyles.h2Text}>フォロー中の動き</Text>
            {data.feed.map((event) => (
              <Pressable key={event.id} style={styles.event} onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)}>
                <Pressable onPress={() => router.push(`/tabs/user/${event.actor.username}`)}>
                  <Avatar user={event.actor} size={36} />
                </Pressable>
                <View style={styles.eventText}>
                  <Text style={styles.eventHeadline}>{feedHeadline(event)}</Text>
                  <Text style={styles.eventMessage}>{event.message}</Text>
                  <Text style={styles.eventTime}>{formatRelativeTime(event.created_at)}</Text>
                </View>
              </Pressable>
            ))}
            {data.feed.length === 0 ? (
              <Text style={styles.empty}>
                フォローしている人の変更がここに流れます。気になる作者のプロフィールからフォローしてください。
              </Text>
            ) : null}
          </View>

          <RecipeRow
            title="いま改良が進んでいるレシピ"
            hint="この30日の変更とアレンジが多い順"
            recipes={data.active}
            empty="まだ改良中のレシピがありません。"
          />
          <RecipeRow title="人気のレシピ" hint="いいねが多い順" recipes={data.popular} empty="まだ公開されたレシピがありません。" />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: 28,
    padding: 20,
  },
  section: {
    gap: 12,
  },
  hint: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  carousel: {
    gap: 16,
  },
  event: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  eventText: {
    flex: 1,
    gap: 3,
  },
  eventHeadline: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.onSurface,
  },
  eventMessage: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  eventTime: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  empty: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
});
