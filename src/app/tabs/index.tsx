import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { formatRelativeTime, getFeed, getPopularRecipes, type Recipe } from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { Avatar } from "../../components/Avatar";
import { colors, textStyles } from "../../theme";

function activityLabel(recipe: Recipe) {
  if (recipe.is_fork) return "アレンジしました";
  return recipe.created_at === recipe.updated_at ? "レシピを公開しました" : "レシピを更新しました";
}

export default function Home() {
  const router = useRouter();
  const { token } = useAuth();
  const [query, setQuery] = useState("");

  const fetchHome = useCallback(
    () =>
      Promise.all([
        getPopularRecipes(token).then((res) => res.data),
        token ? getFeed(token).then((res) => res.data) : Promise.resolve<Recipe[]>([]),
      ]).then(([popular, feed]) => ({ popular, feed })),
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchHome);
  const popular = data?.popular ?? [];
  const feed = data?.feed ?? [];

  function submitSearch() {
    const q = query.trim();
    if (q) router.push({ pathname: "/tabs/search", params: { q } });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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

      {isLoading && !data ? <ActivityIndicator color={colors.roastedBean} /> : null}

      <View style={styles.section}>
        <Text style={textStyles.h2Text}>フォロー中の新着</Text>
        {feed.map((recipe) => (
          <Pressable key={recipe.id} style={styles.activity} onPress={() => router.push(`/tabs/recipe/${recipe.id}`)}>
            <Pressable onPress={() => router.push(`/tabs/user/${recipe.owner.username}`)}>
              <Avatar user={recipe.owner} size={36} />
            </Pressable>
            <View style={styles.activityText}>
              <Text style={textStyles.h4Text}>
                {recipe.owner.username}さんが{activityLabel(recipe)}
              </Text>
              <Text style={styles.activityTitle}>{recipe.title}</Text>
              <Text style={styles.activityTime}>{formatRelativeTime(recipe.updated_at)}</Text>
            </View>
          </Pressable>
        ))}
        {data && feed.length === 0 ? (
          <Text style={styles.empty}>
            まだフォローしている人の投稿がありません。気になる作者のプロフィールからフォローすると、ここに新着が表示されます。
          </Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={textStyles.h2Text}>人気のレシピ</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {popular.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} width={260} />
          ))}
        </ScrollView>
        {data && popular.length === 0 ? <Text style={styles.empty}>まだ公開されたレシピがありません。</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: 24,
    padding: 20,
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
  section: {
    gap: 12,
  },
  carousel: {
    gap: 16,
  },
  activity: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  activityText: {
    flex: 1,
    gap: 2,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
  },
  activityTime: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  empty: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
});
