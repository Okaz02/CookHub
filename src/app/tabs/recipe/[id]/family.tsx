import { useCallback, useMemo } from "react";
import { Text, View, Pressable, FlatList, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Stack } from "expo-router/stack";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../../theme";
import { useAuth } from "../../../../context/AuthContext";
import { flattenFamilyTree, formatEnvironment, getForkTypeLabel, getRecipeFamily } from "../../../../lib/api-recipe";
import { useFocusedRequest } from "../../../../hooks/useFocusedRequest";

const INDENT = 18;
const MAX_INDENT_DEPTH = 8;

export default function RecipeFamily() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = Number(id);
  const router = useRouter();
  const { token } = useAuth();

  const fetchFamily = useCallback(() => getRecipeFamily(recipeId, token).then((res) => res.data), [recipeId, token]);
  const { data, error, isLoading } = useFocusedRequest(fetchFamily);
  const currentId = data?.current_id ?? null;
  const isTruncated = data?.truncated ?? false;
  const errorMessage = error ? "家系図の取得に失敗しました。" : "";
  const rows = useMemo(() => flattenFamilyTree(data?.nodes ?? []), [data]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "家系図" }} />
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(item) => String(item.node.id)}
        initialNumToRender={30}
        windowSize={11}
        ListHeaderComponent={
          rows.length > 0 ? (
            <Text style={styles.summary}>
              このレシピの一族: {rows.length} 件（派生 {rows.length - 1} 件）
              {isTruncated ? "\n派生が多いため、一部のみ表示しています。" : ""}
            </Text>
          ) : null
        }
        ListEmptyComponent={errorMessage ? null : <Text style={styles.emptyText}>表示できるレシピがありません。</Text>}
        renderItem={({ item }) => {
          const isCurrent = item.node.id === currentId;
          return (
            <Pressable
              style={[
                styles.row,
                { marginLeft: Math.min(item.depth, MAX_INDENT_DEPTH) * INDENT },
                isCurrent && styles.rowCurrent,
              ]}
              onPress={() => router.push(`/tabs/recipe/${item.node.id}`)}
            >
              <MaterialIcons
                name={item.node.is_fork ? (item.node.fork_type === "port" ? "swap-horiz" : "fork-right") : "restaurant"}
                size={18}
                color={colors.mutedForest}
              />
              <View style={styles.rowInfo}>
                <Text style={styles.rowTitle}>
                  {item.node.title}
                  {isCurrent ? "（いま見ているレシピ）" : ""}
                </Text>
                <Text style={styles.rowMeta}>
                  {item.node.owner.username} ・ {getForkTypeLabel(item.node.fork_type)} ・ いいね {item.node.stars_count}
                  {item.childCount > 0 ? ` ・ 派生 ${item.childCount}` : ""}
                </Text>
                {item.node.environment.length > 0 ? (
                  <Text style={styles.rowEnvironment}>{formatEnvironment(item.node.environment)}</Text>
                ) : null}
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
            </Pressable>
          );
        }}
      />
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
  summary: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginBottom: 4,
  },
  list: {
    padding: 16,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  rowCurrent: {
    borderColor: colors.roastedBean,
    backgroundColor: colors.surfaceContainerLow,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  rowMeta: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  rowEnvironment: {
    fontSize: 11,
    color: colors.mutedForest,
  },
});
