import { toast } from "sonner-native";
import { errorReason } from "../../../lib/api";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { deleteRecipe, formatRelativeTime, fetchMyRecipeGroups, type MyRecipeGroups, type Recipe } from "../../../lib/api-recipe";
import { confirmAction } from "../../../lib/confirm";
import { RecipeList } from "../../../components/recipe/RecipeList";
import { Section } from "../../../components/ui/Section";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { EmptyState } from "../../../components/ui/EmptyState";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";

const MY_RECIPE_SECTIONS: { key: keyof MyRecipeGroups; title: string; isShared: boolean }[] = [
  { key: "public_recipes", title: "公開中", isShared: false },
  { key: "private_recipes", title: "非公開", isShared: false },
  { key: "shared_recipes", title: "共同編集中", isShared: true },
];

export default function PostList() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const fetchShownRecipeGroups = useMemo(() => (accessToken ? () => fetchMyRecipeGroups(accessToken).then((apiResponse) => apiResponse.data) : null), [accessToken]);
  const { data: myRecipeGroups, isLoading, setData: setMyRecipeGroups } = useFocusedRequest(fetchShownRecipeGroups, "自分のレシピを読み込めませんでした。");

  async function confirmAndDeleteRecipe(recipe: Recipe) {
    if (!accessToken) return;
    if (!(await confirmAction(`「${recipe.title}」を削除しますか？`, "この操作は取り消せません。", "削除する"))) return;
    try {
      await deleteRecipe(recipe.id, accessToken);
      const withoutDeleted = (recipes: Recipe[]) => recipes.filter((ownRecipe) => ownRecipe.id !== recipe.id);
      setMyRecipeGroups(
        (previousGroups) =>
          previousGroups && { ...previousGroups, public_recipes: withoutDeleted(previousGroups.public_recipes), private_recipes: withoutDeleted(previousGroups.private_recipes) }
      );
    } catch (error) {
      toast.error("レシピを削除できませんでした。", { description: errorReason(error) });
    }
  }
  // Empty sections are left out.
  const recipeGroups = myRecipeGroups
    ? MY_RECIPE_SECTIONS.map((section) => ({ ...section, recipes: myRecipeGroups[section.key] })).filter((group) => group.recipes.length > 0)
    : [];

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Button label="新しいレシピを書く" icon="add" size="large" onPress={() => router.push("/tabs/post/write")} />

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}

        {recipeGroups.map((group) => (
          <Section key={group.title} title={group.title} count={group.recipes.length}>
            <RecipeList
              recipes={group.recipes}
              isCompact
              rowOptionsFor={(recipe) => ({
                // The row opens the recipe; only the pen opens the editor.
                trailing: (
                  <View style={styles.actions}>
                    <IconButton
                      icon="edit"
                      label="編集"
                      variant="tonal"
                      size={36}
                      onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } })}
                    />
                    {/* Only the owner can delete; shared recipes only get the pen. */}
                    {group.isShared ? null : (
                      <IconButton
                        icon="delete-outline"
                        label="削除"
                        variant="tonal"
                        size={36}
                        color={colors.error}
                        onPress={() => confirmAndDeleteRecipe(recipe)}
                      />
                    )}
                  </View>
                ),
                meta: `${group.isShared ? `${recipe.owner.username}さん ・ ` : ""}${formatRelativeTime(recipe.updated_at)}`,
              })}
            />
          </Section>
        ))}

        {myRecipeGroups && recipeGroups.length === 0 ? (
          <EmptyState icon="edit-note" title="まだレシピがありません" body="最初のレシピを書いてみましょう" />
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
  scroll: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
});
