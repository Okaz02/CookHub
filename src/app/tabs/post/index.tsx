import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getMyRecipes, getSharedRecipes, groupMyRecipes, type Recipe } from "../../../lib/api-recipe";
import { RecipeList } from "../../../components/RecipeList";
import { Section } from "../../../components/Section";
import { Button } from "../../../components/Button";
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
        <Button label="新しいレシピを書く" icon="add" size="large" onPress={() => router.push("/tabs/post/write")} />

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}

        {groups.map((group) => (
          <Section key={group.title} title={group.title} count={group.recipes.length}>
            <RecipeList
              recipes={group.recipes}
              compact
              rowOptions={(recipe) => ({
                trailing: <MaterialIcons name="edit" size={18} color={colors.outline} />,
                meta: `${group.shared ? `${recipe.owner.username}さんのレシピ ・ ` : ""}更新: ${formatRelativeTime(recipe.updated_at)}`,
                onPress: () => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } }),
              })}
            />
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
  empty: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
