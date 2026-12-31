import { useCallback } from "react";
import { StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, iconSize } from "../../../../../theme";
import { Text } from "../../../../../components/ui/Text";
import { useAuth } from "../../../../../context/AuthContext";
import type { ListRange } from "../../../../../lib/api";
import { formatRelativeTime, fetchRecipeCommits } from "../../../../../lib/api-recipe";
import { usePagedRequest } from "../../../../../hooks/usePagedRequest";
import { ListRow } from "../../../../../components/ui/ListRow";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { LoadingScreen } from "../../../../../components/ui/LoadingScreen";
import { Screen } from "../../../../../components/ui/Screen";

export default function RecipeCommits() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchCommitList = useCallback((range: ListRange) => fetchRecipeCommits(recipeId, range, accessToken), [recipeId, accessToken]);
  const { data: commitList, isLoading, nextPartOf } = usePagedRequest(fetchCommitList, "変更履歴を読み込めませんでした。");

  if (isLoading) return <LoadingScreen />;

  const commitRows = (commitList?.rows ?? []).map((commit) => (
    <ListRow
      key={commit.sha}
      leading={<MaterialIcons name="commit" size={iconSize.md} color={colors.mutedForest} />}
      onPress={() => router.push(`/tabs/recipe/${recipeId}/commits/${commit.sha}`)}
    >
      <Text preset="itemTitle" numberOfLines={2}>
        {commit.message}
      </Text>
      <Text preset="meta" numberOfLines={2}>
        {commit.author.username ? (
          <Text style={styles.authorLink} onPress={() => router.push({ pathname: "/tabs/user/[username]", params: { username: commit.author.username! } })} accessibilityRole="link">
            {commit.author.username}
          </Text>
        ) : (
          "unknown"
        )}{" "}
        ・ {formatRelativeTime(commit.date)}
      </Text>
    </ListRow>
  ));

  return (
    <>
      <Stack.Screen options={{ title: "変更履歴" }} />
      <Screen preset="list" rows={commitRows} nextPart={nextPartOf("rows")}>
        {commitList?.rows.length === 0 && <EmptyState icon="history">まだ変更履歴がありません</EmptyState>}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  authorLink: {
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
});
