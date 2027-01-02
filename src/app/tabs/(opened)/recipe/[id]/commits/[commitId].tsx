import { toast } from "sonner-native";
import { errorReason } from "@/lib/api";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors, spacing } from "@/theme";
import { Text } from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";
import { formatCommitDate, fetchRecipeCommitDetail, restoreRecipe } from "@/lib/api-recipe";
import { useCreateArrangement } from "@/hooks/useCreateArrangement";
import { useFocusedRequest } from "@/hooks/useFocusedRequest";
import { confirmAction } from "@/lib/confirm";
import { RecipeChangesView } from "@/components/recipe/RecipeChangesView";
import { Button } from "@/components/ui/Button";
import { NutritionSummary } from "@/components/recipe/NutritionSummary";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";

export default function CommitDetailScreen() {
  const { id: recipeId, commitId } = useLocalSearchParams<{ id: string; commitId: string }>();
  const router = useRouter();
  const accessToken = useAuth().accessToken!;

  const fetchCommit = useCallback(
    () => fetchRecipeCommitDetail(recipeId, commitId, accessToken),
    [recipeId, commitId, accessToken]
  );
  const { data: commit, isLoading } = useFocusedRequest(fetchCommit, "変更内容を読み込めませんでした。");
  const [isRestoring, setIsRestoring] = useState(false);
  const { createArrangement, arrangingRecipeId } = useCreateArrangement();

  async function confirmAndRestoreCommit() {
    if (!commit) return;
    const isConfirmed = await confirmAction(
      "この時点の作り方に戻しますか？",
      "タイトル・写真・説明・人数・調理器具・材料・手順がこの時点の内容に戻ります。戻したことも変更履歴に残ります。",
      "戻す",
      false
    );
    if (!isConfirmed) return;
    setIsRestoring(true);
    try {
      await restoreRecipe(recipeId, commit.sha, accessToken);
      router.dismissTo(`/tabs/recipe/${recipeId}`);
    } catch (error) {
      toast.error("元に戻せませんでした。", { description: errorReason(error) });
    } finally {
      setIsRestoring(false);
    }
  }

  if (isLoading) return <LoadingScreen />;
  if (!commit) return <EmptyState icon="error-outline">変更内容を読み込めませんでした</EmptyState>;

  return (
    <Screen preset="scroll">
      <Stack.Screen options={{ title: "更新内容" }} />
      <Text preset="itemTitle">{commit.message}</Text>
      <Text preset="meta">
        {commit.author.username} ・ {formatCommitDate(commit.date)}
      </Text>

      <RecipeChangesView changes={commit.changes} />

      {commit.nutrition !== null && commit.nutrition.counted.length > 0 && <NutritionSummary title="この版の塩分・糖質" nutrition={commit.nutrition} />}

      {commit.snapshot !== null && commit.permissions.push && (
        <View style={styles.section}>
          <Button label="この時点の作り方に戻す" size="lg" onPress={confirmAndRestoreCommit} isLoading={isRestoring} />
        </View>
      )}
      {commit.snapshot !== null && !commit.permissions.member && (
        <View style={styles.section}>
          <Button label="この版をアレンジ" icon="fork-right" size="lg" onPress={() => createArrangement(recipeId, commit.sha)} isLoading={arrangingRecipeId !== null} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
});
