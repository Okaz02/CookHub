import { useCallback } from "react";
import { Text, View, FlatList, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, spacing, iconSize, textStyles } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, fetchRecipeCommits } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { ListRow } from "../../../../../components/ui/ListRow";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { LoadingScreen } from "../../../../../components/ui/LoadingScreen";

export default function RecipeCommits() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchCommitList = useCallback(() => fetchRecipeCommits(recipeId, accessToken).then((apiResponse) => apiResponse.data), [recipeId, accessToken]);
  const { data: loadedCommits, isLoading } = useFocusedRequest(fetchCommitList, "変更履歴を読み込めませんでした。");
  const commits = loadedCommits ?? [];

  if (isLoading && !loadedCommits) {
    return (
      <LoadingScreen />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "変更履歴" }} />
      <FlatList
        contentContainerStyle={styles.list}
        data={commits}
        keyExtractor={(commit) => commit.sha}
        ListEmptyComponent={loadedCommits ? <EmptyState icon="history">まだ変更履歴がありません</EmptyState> : null}
        renderItem={({ item: commit }) => (
          <ListRow
            leading={<MaterialIcons name="commit" size={iconSize.md} color={colors.mutedForest} />}
            onPress={() => router.push(`/tabs/recipe/${recipeId}/commits/${commit.sha}`)}
          >
            <Text style={textStyles.itemTitle} numberOfLines={2}>
              {commit.message}
            </Text>
            <Text style={textStyles.meta} numberOfLines={2}>
              {commit.author.username ? (
                <Text style={styles.authorLink} onPress={() => router.push(`/tabs/user/${commit.author.username}`)} accessibilityRole="link">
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
    </View>
  );
}

const styles = StyleSheet.create({
  authorLink: {
    color: colors.mutedForest,
    textDecorationLine: "underline",
  },
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  list: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
});
