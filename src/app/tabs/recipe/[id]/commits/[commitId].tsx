import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, fetchRecipeDetail, fetchRecipeCommitDetail, restoreRecipe } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { confirmAction } from "../../../../../lib/confirm";
import { RecipeChangesView } from "../../../../../components/recipe/RecipeChangesView";
import { Button } from "../../../../../components/ui/Button";
import { NutritionSummary } from "../../../../../components/recipe/NutritionSummary";

export default function CommitDetailScreen() {
  const { id: recipeId, commitId } = useLocalSearchParams<{ id: string; commitId: string }>();
  const router = useRouter();
  const { token } = useAuth();

  const fetchCommitAndRecipe = useCallback(
    () =>
      Promise.all([
        fetchRecipeCommitDetail(recipeId, commitId, token).then((apiResponse) => apiResponse.data),
        fetchRecipeDetail(recipeId, token).then((apiResponse) => apiResponse.data),
      ]).then(([commit, recipe]) => ({ commit, recipe })),
    [recipeId, commitId, token]
  );
  const { data: commitAndRecipe, error: loadError, isLoading } = useFocusedRequest(fetchCommitAndRecipe);
  const commit = commitAndRecipe?.commit ?? null;
  const recipe = commitAndRecipe?.recipe ?? null;
  const [restoreMessage, setRestoreMessage] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);

  async function handleRestore() {
    if (!token || !commit) return;
    const isConfirmed = await confirmAction(
      "この時点の作り方に戻しますか？",
      "タイトル・説明・人数・調理器具・材料・手順がこの時点の内容に戻ります。戻したことも変更履歴に残ります。",
      "戻す",
      false
    );
    if (!isConfirmed) return;
    setIsRestoring(true);
    setRestoreMessage("");
    try {
      await restoreRecipe(recipeId, commit.sha, token);
      router.replace(`/tabs/recipe/${recipeId}`);
    } catch {
      setRestoreMessage("元に戻せませんでした。");
    } finally {
      setIsRestoring(false);
    }
  }

  if (isLoading && !commit) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (loadError || !commit) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{loadError ? "変更内容の取得に失敗しました。" : "更新内容が見つかりませんでした。"}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "更新内容" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.message}>{commit.message}</Text>
        <Text style={styles.meta}>
          {commit.author.username ?? "unknown"} ・ {formatCommitDate(commit.date)}
        </Text>

        <RecipeChangesView changes={commit.changes} />

        {commit.nutrition && commit.nutrition.counted.length > 0 ? (
          <View style={styles.nutrition}>
            <Text style={styles.nutritionTitle}>この版の塩分・糖質</Text>
            <NutritionSummary nutrition={commit.nutrition} />
          </View>
        ) : null}

        {commit.snapshot && recipe?.permissions.push ? (
          <View style={styles.section}>
            {restoreMessage ? <Text style={styles.errorText}>{restoreMessage}</Text> : null}
            <Button label="この時点の作り方に戻す" size="large" onPress={handleRestore} isLoading={isRestoring} />
          </View>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: 24,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  message: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  section: {
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  nutrition: {
    gap: 8,
  },
  nutritionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
});
