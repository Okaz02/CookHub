import { useCallback } from "react";
import { Text, View, FlatList, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../../theme";
import { useAuth } from "../../../../../context/AuthContext";
import { formatCommitDate, getRecipeCommits } from "../../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../../hooks/useFocusedRequest";
import { ListRow } from "../../../../../components/ListRow";

export default function RecipeCommits() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token } = useAuth();

  const fetchCommits = useCallback(() => getRecipeCommits(recipeId, token).then((res) => res.data), [recipeId, token]);
  const { data, error, isLoading } = useFocusedRequest(fetchCommits);
  const commits = data ?? [];
  const errorMessage = error ? "変更履歴の取得に失敗しました。" : "";

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "変更履歴" }} />
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={commits}
        keyExtractor={(item) => item.sha}
        ListEmptyComponent={<Text style={styles.emptyText}>まだ変更履歴がありません。</Text>}
        renderItem={({ item }) => (
          <ListRow
            title={item.message}
            leading={<MaterialIcons name="commit" size={18} color={colors.mutedForest} />}
            meta={
              <>
                {item.author.username ? (
                  <Text style={styles.authorLink} onPress={() => router.push(`/tabs/user/${item.author.username}`)}>
                    {item.author.username}
                  </Text>
                ) : (
                  "unknown"
                )}{" "}
                ・ {formatCommitDate(item.date)}
              </>
            }
            onPress={() => router.push(`/tabs/recipe/${recipeId}/commits/${item.sha}`)}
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
    padding: 12,
  },
  emptyText: {
    textAlign: "center",
    color: colors.onSurfaceVariant,
    padding: 24,
  },
  list: {
    padding: 20,
    gap: 10,
  },
});
