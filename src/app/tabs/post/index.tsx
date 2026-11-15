import { useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getMyRecipes, getSharedRecipes, groupMyRecipes, type Recipe } from "../../../lib/api-recipe";
import { RecipeRow } from "../../../components/RecipeRow";
import { Section } from "../../../components/Section";
import { useFocusedRequest } from "../../../hooks/useFocusedRequest";

export default function PostList() {
  const router = useRouter();
  const { token } = useAuth();
  const fetchRecipes = useMemo(
    () =>
      token
        ? () =>
            Promise.all([
              getMyRecipes(token).then((res) => res.data),
              getSharedRecipes(token)
                .then((res) => res.data)
                .catch((): Recipe[] => []),
            ]).then(([own, shared]) => ({ own, shared }))
        : null,
    [token]
  );
  const { data, isLoading } = useFocusedRequest(fetchRecipes);
  const groups = groupMyRecipes(data?.own ?? [], data?.shared ?? []);

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Pressable style={styles.newButton} onPress={() => router.push("/tabs/post/write")}>
          <MaterialIcons name="add" size={20} color={colors.linenCream} />
          <Text style={styles.newButtonText}>新しいレシピを書く</Text>
        </Pressable>

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}

        {groups.map((group) => (
          <Section key={group.title} title={group.title} count={group.recipes.length}>
            {group.recipes.map((recipe) => (
              <RecipeRow
                key={recipe.id}
                recipe={recipe}
                trailing={<MaterialIcons name="edit" size={18} color={colors.outline} />}
                meta={`${group.shared ? `${recipe.owner.username}さんのレシピ ・ ` : ""}更新: ${formatRelativeTime(recipe.updated_at)}`}
                onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
              />
            ))}
          </Section>
        ))}

        {data && groups.length === 0 ? (
          <Text style={styles.empty}>まだレシピがありません。</Text>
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
  scroll: {
    flex: 1,
  },
  content: {
    gap: 24,
    padding: 20,
  },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.roastedBean,
  },
  newButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.linenCream,
  },
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
