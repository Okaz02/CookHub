import { useMemo } from "react";
import { Text, View, Image, Pressable, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getSharedRecipes, getUserRecipe, type Recipe } from "../../../lib/api-recipe";
import { RecipeStateBadges } from "../../../components/RecipeStateBadges";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";

export default function PostList() {
  const router = useRouter();
  const { token } = useAuth();
  const fetchRecipes = useMemo(
    () =>
      token
        ? () =>
            Promise.all([
              getUserRecipe(token).then((res) => res.data),
              // 共有一覧が取れなくても自分のレシピは出す
              getSharedRecipes(token)
                .then((res) => res.data)
                .catch((): Recipe[] => []),
            ]).then(([own, shared]) => ({ own, shared }))
        : null,
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchRecipes);
  const recipes = data?.own ?? [];
  const sharedRecipes = data?.shared ?? [];

  function renderRecipeCard(recipe: Recipe, showOwner: boolean) {
    return (
      <Pressable
        key={recipe.id}
        style={styles.draftCard}
        onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
      >
        {recipe.thumbnail ? (
          <Image style={styles.draftThumbnail} source={{ uri: recipe.thumbnail }} />
        ) : (
          <View style={styles.draftThumbnail} />
        )}
        <View style={styles.draftInfo}>
          <Text style={styles.draftTitle}>{recipe.title}</Text>
          <RecipeStateBadges recipe={recipe} showFork />
          <Text style={styles.draftMeta}>
            {showOwner ? `オーナー: ${recipe.owner.username} ・ ` : ""}最終更新: {formatRelativeTime(recipe.updated_at)}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
      </Pressable>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>投稿</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Pressable style={styles.newButton} onPress={() => router.push("/tabs/post/write")}>
          <MaterialIcons name="add" size={20} color={colors.linenCream} />
          <Text style={styles.newButtonText}>新規レシピを作成</Text>
        </Pressable>

        <Text style={styles.sectionLabel}>自分のレシピ</Text>

        {isLoading ? (
          <ActivityIndicator color={colors.roastedBean} />
        ) : (
          <View style={styles.draftList}>
            {recipes.map((recipe) => renderRecipeCard(recipe, false))}
            {recipes.length === 0 ? <Text style={styles.emptyText}>まだレシピがありません。</Text> : null}
          </View>
        )}

        {sharedRecipes.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>共同編集中のレシピ</Text>
            <View style={styles.draftList}>{sharedRecipes.map((recipe) => renderRecipeCard(recipe, true))}</View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  newButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.linenCream,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  emptyText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingVertical: 12,
  },
  draftList: {
    gap: 10,
  },
  draftCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  draftThumbnail: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainer,
  },
  draftInfo: {
    flex: 1,
    gap: 2,
  },
  draftTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  draftMeta: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
});
