import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  FEED_EVENT_LABEL,
  formatRelativeTime,
  getActiveRecipes,
  getFeed,
  getPopularRecipes,
  type FeedEvent,
  type Recipe,
} from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { Avatar } from "../../components/Avatar";
import { AddKitchenCard, KitchenCard } from "../../components/KitchenCard";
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

  function submitSearch() {
    const q = query.trim();
    if (q) router.push({ pathname: "/tabs/search", params: { q } });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={20} color={colors.outline} />
          <TextInput
            style={styles.searchInput}
            placeholder="レシピ名・材料・作者で検索"
            placeholderTextColor={colors.outline}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
          />
        </View>
        <Pressable style={styles.filterButton} onPress={() => router.push("/tabs/search")}>
          <MaterialIcons name="tune" size={20} color={colors.roastedBean} />
        </Pressable>
      </View>

      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}

      {data ? (
        <>
          {token ? (
            <View style={styles.section}>
              <Text style={textStyles.h2Text}>マイキッチンで探す</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {data.kitchens.map((kitchen, index) => (
                  <KitchenCard
                    key={kitchen.id}
                    kitchen={kitchen}
                    index={index}
                    onPress={() => router.push({ pathname: "/tabs/search", params: { kitchen: String(kitchen.id) } })}
                  />
                ))}
                {data.kitchens.length === 0 ? <AddKitchenCard onPress={() => router.push("/tabs/kitchens")} /> : null}
              </ScrollView>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={textStyles.h2Text}>フォロー中の動き</Text>
            {data.feed.map((event) => (
              <Pressable key={event.id} style={styles.event} onPress={() => router.push(`/tabs/recipe/${event.recipe.id}`)}>
                <Pressable onPress={() => router.push(`/tabs/user/${event.actor.username}`)}>
                  <Avatar user={event.actor} size={36} />
                </Pressable>
                <View style={styles.eventText}>
                  <Text style={textStyles.h4Text}>
                    {event.actor.username}さんが「{event.recipe.title}」で{FEED_EVENT_LABEL[event.kind]}
                  </Text>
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
  eventMessage: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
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
