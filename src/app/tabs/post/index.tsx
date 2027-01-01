import { toast } from "sonner-native";
import { errorReason, totalOf, type ListRange } from "../../../lib/api";
import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors, spacing } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { deleteRecipe, formatRelativeTime, fetchMyRecipeGroups } from "../../../lib/api-recipe";
import type { MyRecipesList, Recipe } from "../../../lib/api-schema";
import { confirmAction } from "../../../lib/confirm";
import { RecipeRow } from "../../../components/recipe/RecipeList";
import { Section } from "../../../components/ui/Section";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { EmptyState } from "../../../components/ui/EmptyState";
import { usePagedRequest } from "../../../hooks/usePagedRequest";
import { Screen } from "../../../components/ui/Screen";

const MY_RECIPE_SECTIONS: { key: MyRecipesList; title: string; isShared: boolean }[] = [
  { key: "public_recipes", title: "公開中", isShared: false },
  { key: "private_recipes", title: "非公開", isShared: false },
  { key: "shared_recipes", title: "共同編集中", isShared: true },
];

export default function PostList() {
  const router = useRouter();
  const accessToken = useAuth().accessToken!;
  const fetchShownRecipeGroups = useCallback((range: ListRange<MyRecipesList>) => fetchMyRecipeGroups(range, accessToken), [accessToken]);
  const { data: myRecipeGroups, isLoading, reload, nextPartOf } = usePagedRequest(fetchShownRecipeGroups, "自分のレシピを読み込めませんでした。");

  async function confirmAndDeleteRecipe(recipe: Recipe) {
    if (!(await confirmAction(`「${recipe.title}」を削除しますか？`, "この操作は取り消せません。", "削除する"))) return;
    try {
      await deleteRecipe(recipe.id, accessToken);
      reload();
    } catch (error) {
      toast.error("レシピを削除できませんでした。", { description: errorReason(error) });
    }
  }

  const recipeGroups = myRecipeGroups
    ? MY_RECIPE_SECTIONS.map((section) => ({ ...section, recipes: myRecipeGroups[section.key], count: totalOf(myRecipeGroups, section.key), nextPart: nextPartOf(section.key) })).filter(
        (group) => group.recipes.length > 0
      )
    : [];
  // A group whose rows are not all here ends the list; the groups after it follow once it is complete.
  const growingGroup = recipeGroups.find((group) => group.nextPart !== null);
  const shownGroups = growingGroup ? recipeGroups.slice(0, recipeGroups.indexOf(growingGroup) + 1) : recipeGroups;

  const recipeRows = shownGroups.flatMap((group) => [
    <Section key={group.title} title={group.title} count={group.count} />,
    ...group.recipes.map((recipe) => (
      <RecipeRow
        key={recipe.id}
        recipe={recipe}
        meta={`${group.isShared ? `${recipe.owner.username}さん ・ ` : ""}${formatRelativeTime(recipe.updated_at)}`}
        trailing={
          <View style={styles.actions}>
            <IconButton icon="edit" label="編集" onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } })} />
            {/* Only the owner can delete; shared recipes only get the pen. */}
            {!group.isShared && <IconButton icon="delete-outline" label="削除" onPress={() => confirmAndDeleteRecipe(recipe)} />}
          </View>
        }
      />
    )),
  ]);

  return (
    <Screen preset="list" rows={recipeRows} nextPart={growingGroup?.nextPart ?? null}>
      <Button label="新しいレシピを書く" icon="add" size="lg" onPress={() => router.push("/tabs/post/write")} />

      {isLoading && <ActivityIndicator color={colors.roastedBean} />}

      {myRecipeGroups !== null && recipeGroups.length === 0 && (
        <EmptyState icon="edit-note">まだレシピがありません</EmptyState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
