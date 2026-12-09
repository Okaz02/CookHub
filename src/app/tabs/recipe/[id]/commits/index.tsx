import { errorReason } from "../../../../../lib/api";
import { ErrorNotice } from "../../../../../components/ui/ErrorNotice";
import { useCallback } from "react";
import { Text, View, FlatList, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, fetchRecipeCommits } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { ListRow } from "../../../../../components/ui/ListRow";
import { EmptyState } from "../../../../../components/ui/EmptyState";
import { LoadingOrErrorScreen } from "../../../../../components/ui/LoadingOrErrorScreen";

export default function RecipeCommits() {
  const { id: recipeId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accessToken } = useAuth();

  const fetchCommitList = useCallback(() => fetchRecipeCommits(recipeId, accessToken).then((apiResponse) => apiResponse.data), [recipeId, accessToken]);
  const { data: loadedCommits, error: loadError, isLoading } = useFocusedRequest(fetchCommitList);
  const commits = loadedCommits ?? [];

  if (isLoading) {
    return (
      <LoadingOrErrorScreen />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "変更履歴" }} />
      {loadError ? <ErrorNotice message="変更履歴を読み込めませんでした。" detail={errorReason(loadError)} /> : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={commits}
        keyExtractor={(commit) => commit.sha}
        ListEmptyComponent={<EmptyState icon="history" title="まだ変更履歴がありません" />}
        renderItem={({ item: commit }) => (
          <ListRow
            title={commit.message}
            leading={<MaterialIcons name="commit" size={18} color={colors.mutedForest} />}
            meta={
              <>
                {commit.author.username ? (
                  <Text style={styles.authorLink} onPress={() => router.push(`/tabs/user/${commit.author.username}`)}>
                    {commit.author.username}
                  </Text>
                ) : (
                  "unknown"
                )}{" "}
                ・ {formatCommitDate(commit.date)}
              </>
            }
            onPress={() => router.push(`/tabs/recipe/${recipeId}/commits/${commit.sha}`)}
          />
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
    padding: 20,
    gap: 10,
  },
});
