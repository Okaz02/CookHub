import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getMyRecipes, getSharedRecipes, groupMyRecipes, type Recipe } from "../../../lib/api-recipe";
import { RecipeList } from "../../../components/recipe/RecipeList";
import { Section } from "../../../components/ui/Section";
import { Button } from "../../../components/ui/Button";
import { IconButton } from "../../../components/ui/IconButton";
import { EmptyState } from "../../../components/ui/EmptyState";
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
                // The row opens the recipe; only the pen opens the editor.
                trailing: (
                  <IconButton
                    icon="edit"
                    label="編集"
                    variant="tonal"
                    size={36}
                    onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: recipe.id } })}
                  />
                ),
                meta: `${group.shared ? `${recipe.owner.username}さん ・ ` : ""}${formatRelativeTime(recipe.updated_at)}`,
              })}
            />
          </Section>
        ))}

        {data && groups.length === 0 ? (
          <EmptyState icon="edit-note" title="まだレシピがありません" body="最初のレシピを書いてみましょう" />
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
});
