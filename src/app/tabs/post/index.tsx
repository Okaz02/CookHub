import { useMemo } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getMyRecipes, getSharedRecipes, type Recipe } from "../../../lib/api-recipe";
import { RecipeBadges } from "../../../components/RecipeBadges";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";

export default function PostList() {
  const router = useRouter();
  const { token } = useAuth();
  const fetchRecipes = useMemo(
    () =>
      token
        ? () =>
            Promise.all([
              getMyRecipes(token).then((res) => res.data),
              getSharedRecipes(token)
                .then((res) => res.data)
                .catch((): Recipe[] => []),
            ]).then(([own, shared]) => ({ own, shared }))
        : null,
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchRecipes);
  const own = data?.own ?? [];
  const sections = [
    { title: "公開中", recipes: own.filter((recipe) => recipe.visibility === "public"), showOwner: false },
    { title: "非公開", recipes: own.filter((recipe) => recipe.visibility === "private"), showOwner: false },
    { title: "共同編集中", recipes: data?.shared ?? [], showOwner: true },
  ];

  function renderRecipe(recipe: Recipe, showOwner: boolean) {
    return (
      <Pressable
        key={recipe.id}
        style={styles.card}
        onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
      >
        {recipe.thumbnail ? (
          <Image style={styles.thumbnail} source={{ uri: recipe.thumbnail }} />
        ) : (
          <View style={styles.thumbnail} />
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{recipe.title}</Text>
          <RecipeBadges recipe={recipe} />
          <Text style={styles.cardMeta}>
            {showOwner ? `${recipe.owner.username}さんのレシピ ・ ` : ""}更新: {formatRelativeTime(recipe.updated_at)}
          </Text>
        </View>
        <MaterialIcons name="edit" size={18} color={colors.outline} />
      </Pressable>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>投稿</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Pressable style={styles.newButton} onPress={() => router.push("/tabs/post/write")}>
          <MaterialIcons name="add" size={20} color={colors.linenCream} />
          <Text style={styles.newButtonText}>新しいレシピを書く</Text>
        </Pressable>

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}

        {sections.map((section) =>
          section.recipes.length > 0 ? (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionLabel}>
                {section.title}（{section.recipes.length}）
              </Text>
              {section.recipes.map((recipe) => renderRecipe(recipe, section.showOwner))}
            </View>
          ) : null
        )}

        {data && own.length === 0 && sections[2].recipes.length === 0 ? (
          <Text style={styles.empty}>まだレシピがありません。</Text>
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
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 16,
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
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainer,
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  cardMeta: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
