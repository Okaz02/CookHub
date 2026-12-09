import { toast } from "sonner-native";
import { errorReason } from "../../../../../lib/api";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, fetchRecipeCommitDetail, restoreRecipe } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { confirmAction } from "../../../../../lib/confirm";
import { RecipeChangesView } from "../../../../../components/recipe/RecipeChangesView";
import { Button } from "../../../../../components/ui/Button";
import { NutritionSummary } from "../../../../../components/recipe/NutritionSummary";
import { LoadingOrErrorScreen } from "../../../../../components/ui/LoadingOrErrorScreen";

export default function CommitDetailScreen() {
  const { id: recipeId, commitId } = useLocalSearchParams<{ id: string; commitId: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchCommit = useCallback(
    () => fetchRecipeCommitDetail(recipeId, commitId, accessToken).then((apiResponse) => apiResponse.data),
    [recipeId, commitId, accessToken]
  );
  const { data: commit, error: loadError, isLoading } = useFocusedRequest(fetchCommit);
  const [isRestoring, setIsRestoring] = useState(false);

  async function confirmAndRestoreCommit() {
    if (!accessToken || !commit) return;
    const isConfirmed = await confirmAction(
      "この時点の作り方に戻しますか？",
      "タイトル・説明・人数・調理器具・材料・手順がこの時点の内容に戻ります。戻したことも変更履歴に残ります。",
      "戻す",
      false
    );
    if (!isConfirmed) return;
    setIsRestoring(true);
    try {
      await restoreRecipe(recipeId, commit.sha, accessToken);
      router.replace(`/tabs/recipe/${recipeId}`);
    } catch (error) {
      toast.error("元に戻せませんでした。", { description: errorReason(error) });
    } finally {
      setIsRestoring(false);
    }
  }

  if (isLoading && !commit) {
    return (
      <LoadingOrErrorScreen />
    );
  }

  if (loadError || !commit) {
    return (
      <LoadingOrErrorScreen errorMessage="変更内容を読み込めませんでした。" errorDetail={errorReason(loadError)} />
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

        {commit.snapshot && commit.permissions.push ? (
          <View style={styles.section}>
            <Button label="この時点の作り方に戻す" size="large" onPress={confirmAndRestoreCommit} isLoading={isRestoring} />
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
