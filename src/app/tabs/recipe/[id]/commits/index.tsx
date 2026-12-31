import { useCallback } from "react";
import { FlatList, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, spacing, iconSize } from "../../../../../theme";
import { Text } from "../../../../../components/ui/Text";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, fetchRecipeCommits } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { ListRow } from "../../../../../components/ui/ListRow";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { LoadingScreen } from "../../../../../components/ui/LoadingScreen";
import { Screen } from "../../../../../components/ui/Screen";

export default function RecipeCommits() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchCommitList = useCallback(() => fetchRecipeCommits(recipeId, accessToken), [recipeId, accessToken]);
  const { data: commits, isLoading } = useFocusedRequest(fetchCommitList, "変更履歴を読み込めませんでした。");

  if (isLoading) return <LoadingScreen />;

  return (
    <Screen preset="fixed">
      <Stack.Screen options={{ title: "変更履歴" }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={commits ?? undefined}
        keyExtractor={(commit) => commit.sha}
        ListEmptyComponent={commits ? <EmptyState icon="history">まだ変更履歴がありません</EmptyState> : undefined}
        renderItem={({ item: commit }) => (
          <ListRow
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
              ・ {formatCommitDate(commit.date)}
            </Text>
          </ListRow>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  authorLink: {
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
  list: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
});
