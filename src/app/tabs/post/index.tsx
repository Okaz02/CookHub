import { useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../../theme";
import { useAuth } from "../../../context/AuthContext";
import { formatRelativeTime, getMyRecipes, getSharedRecipes, type Recipe } from "../../../lib/api-recipe";
import { RecipeBadges } from "../../../components/RecipeBadges";
import { ListRow, ListThumbnail } from "../../../components/ListRow";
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
  const own = data?.own ?? [];
  const sections = [
    { title: "公開中", recipes: own.filter((recipe) => recipe.visibility === "public"), showOwner: false },
    { title: "非公開", recipes: own.filter((recipe) => recipe.visibility === "private"), showOwner: false },
    { title: "共同編集中", recipes: data?.shared ?? [], showOwner: true },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Pressable style={styles.newButton} onPress={() => router.push("/tabs/post/write")}>
          <MaterialIcons name="add" size={20} color={colors.linenCream} />
          <Text style={styles.newButtonText}>新しいレシピを書く</Text>
        </Pressable>

        {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}

        {sections.map((section) =>
          section.recipes.length > 0 ? (
            <Section key={section.title} title={section.title} count={section.recipes.length}>
              {section.recipes.map((recipe) => (
                <ListRow
                  key={recipe.id}
                  title={recipe.title}
                  leading={<ListThumbnail uri={recipe.thumbnail} />}
                  trailing={<MaterialIcons name="edit" size={18} color={colors.outline} />}
                  meta={`${section.showOwner ? `${recipe.owner.username}さんのレシピ ・ ` : ""}更新: ${formatRelativeTime(recipe.updated_at)}`}
                  onPress={() => router.push({ pathname: "/tabs/post/write", params: { id: String(recipe.id) } })}
                >
                  <RecipeBadges recipe={recipe} />
                </ListRow>
              ))}
            </Section>
          ) : null
        )}

        {data && own.length === 0 && sections[2].recipes.length === 0 ? (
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
