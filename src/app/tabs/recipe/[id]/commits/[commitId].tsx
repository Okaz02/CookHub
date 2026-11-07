import { useCallback, useState } from "react";
import { Text, View, ScrollView, ActivityIndicator, StyleSheet, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import { colors } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import {
  formatCommitDate,
  getCommitAuthorName,
  getRecipe,
  getRecipeCommit,
  restoreRecipe,
  RECIPE_STATUS_LABEL,
  type CommitDetail,
  type DiffRow,
  type RecipeStatus,
} from "../../../../../lib/api-recipe";
import { errorStatus } from "../../../../../lib/api";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { confirmAction } from "../../../../../lib/confirm";
import { RecipeCompare } from "../../../../../components/RecipeCompare";

const DIFF_LABEL: Record<DiffRow["diff_type"], string> = {
  added: "追加",
  modified: "変更",
  removed: "削除",
};

const SECTION_LABEL: Record<string, string> = {
  info: "レシピ情報",
  environment: "必須環境",
  ingredients: "材料",
  steps: "手順",
};

const FIELD_LABEL: Record<string, string> = {
  sort_order: "順番",
  key_name: "項目",
  value: "内容",
  name: "材料名",
  amount: "分量",
  unit: "単位",
  body: "手順",
  image_url: "画像URL",
  title: "タイトル",
  description: "説明",
  thumbnail: "サムネイル",
  recipe_status: "公開状態",
};

function formatValue(field: string, value: unknown) {
  if (value === null || value === undefined) return "";
  if (field === "sort_order" && typeof value === "number") return String(value + 1);
  if (field === "recipe_status" && typeof value === "string" && value in RECIPE_STATUS_LABEL) {
    return RECIPE_STATUS_LABEL[value as RecipeStatus];
  }
  return String(value);
}

function DiffRowView({ row }: { row: DiffRow }) {
  const fields = Object.keys(row)
    .filter((key) => key.startsWith("to_"))
    .map((key) => key.slice(3))
    .filter((field) => {
      const from = formatValue(field, row[`from_${field}`]);
      const to = formatValue(field, row[`to_${field}`]);
      if (row.diff_type === "modified") return from !== to;
      return (row.diff_type === "removed" ? from : to) !== "";
    });

  return (
    <View style={styles.diffRow}>
      <View style={[styles.diffBadge, styles[`diffBadge_${row.diff_type}` as const]]}>
        <Text style={styles.diffBadgeText}>{DIFF_LABEL[row.diff_type]}</Text>
      </View>
      <View style={styles.diffFields}>
        {fields.map((field) => {
          const from = formatValue(field, row[`from_${field}`]);
          const to = formatValue(field, row[`to_${field}`]);
          return (
            <View key={field} style={styles.diffField}>
              <Text style={styles.diffFieldLabel}>{FIELD_LABEL[field] ?? field}</Text>
              {row.diff_type === "modified" ? (
                <Text style={styles.diffFieldValue}>
                  <Text style={styles.diffFrom}>{from}</Text> {"→"} <Text style={styles.diffTo}>{to}</Text>
                </Text>
              ) : (
                <Text style={styles.diffFieldValue}>{row.diff_type === "removed" ? from : to}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function CommitDetailScreen() {
  const { id, commitId } = useLocalSearchParams<{ id: string; commitId: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token } = useAuth();

  const fetchCommit = useCallback(
    () =>
      Promise.all([
        getRecipeCommit(recipeId, commitId, token).then((res) => res.data),
        getRecipe(recipeId, token).then((res) => res.data),
      ]).then(([commit, recipe]) => ({ commit, recipe })),
    [recipeId, commitId, token]
  );
  const { data, error, isLoading } = useFocusedRequest(fetchCommit);
  const commit = data?.commit ?? null;
  const recipe = data?.recipe ?? null;
  const errorMessage = error ? "変更内容の取得に失敗しました。" : "";
  const [restoreMessage, setRestoreMessage] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);

  async function handleRestore() {
    if (!token || !commit) return;
    const confirmed = await confirmAction(
      "この時点の作り方に戻しますか？",
      "タイトル・説明・必須環境・材料・手順がこの時点の内容に戻ります。戻したことも変更履歴に残ります。",
      "戻す",
      false
    );
    if (!confirmed) return;
    setIsRestoring(true);
    setRestoreMessage("");
    try {
      await restoreRecipe(recipeId, commit.sha, token);
      router.replace(`/tabs/recipe/${recipeId}`);
    } catch (restoreError) {
      setRestoreMessage(
        errorStatus(restoreError) === 409
          ? "この時点のタイトルと同じ名前のレシピを既に持っているため戻せません。"
          : "元に戻せませんでした。"
      );
    } finally {
      setIsRestoring(false);
    }
  }

  if (errorMessage || !commit) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{errorMessage || "更新内容が見つかりませんでした。"}</Text>
      </View>
    );
  }

  const sections = (Object.keys(SECTION_LABEL) as (keyof CommitDetail["changes"])[])
    .map((key) => ({ key, label: SECTION_LABEL[key], rows: commit.changes[key] ?? [] }))
    .filter((section) => section.rows.length > 0);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "更新内容" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.message}>{commit.message}</Text>
        <Text style={styles.meta}>
          {getCommitAuthorName(commit.author)} ・ {formatCommitDate(commit.date)}
        </Text>

        {sections.length === 0 ? (
          <Text style={styles.emptyText}>この更新には変更内容がありません。</Text>
        ) : (
          sections.map((section) => (
            <View key={section.key} style={styles.section}>
              <Text style={styles.sectionTitle}>{section.label}</Text>
              {section.rows.map((row, index) => (
                <DiffRowView key={index} row={row} />
              ))}
            </View>
          ))
        )}

        {commit.snapshot && recipe ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>この時点のレシピと今のレシピ</Text>
            <RecipeCompare
              before={recipe}
              after={commit.snapshot}
              beforeLabel="今"
              afterLabel="この時点"
            />
            {restoreMessage ? <Text style={styles.errorText}>{restoreMessage}</Text> : null}
            {recipe.permissions.admin ? (
              <Pressable style={styles.restoreButton} onPress={handleRestore} disabled={isRestoring}>
                {isRestoring ? (
                  <ActivityIndicator size="small" color={colors.linenCream} />
                ) : (
                  <Text style={styles.restoreButtonText}>この時点の作り方に戻す</Text>
                )}
              </Pressable>
            ) : null}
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
  emptyText: {
    color: colors.onSurfaceVariant,
    textAlign: "center",
    paddingTop: 24,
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
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  diffRow: {
    flexDirection: "row",
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  diffBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.surfaceContainer,
  },
  diffBadge_added: {
    backgroundColor: colors.secondaryContainer,
  },
  diffBadge_modified: {
    backgroundColor: "rgba(166,123,115,0.25)",
  },
  diffBadge_removed: {
    backgroundColor: "rgba(186,26,26,0.15)",
  },
  diffBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  diffFields: {
    flex: 1,
    gap: 4,
  },
  diffField: {
    gap: 2,
  },
  diffFieldLabel: {
    fontSize: 10,
    color: colors.outline,
  },
  diffFieldValue: {
    fontSize: 12,
    color: colors.onSurface,
  },
  diffFrom: {
    color: colors.error,
    textDecorationLine: "line-through",
  },
  diffTo: {
    color: colors.mutedForest,
    fontWeight: "600",
  },
  restoreButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.roastedBean,
  },
  restoreButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
});
