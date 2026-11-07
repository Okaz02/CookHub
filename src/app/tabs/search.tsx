import { useCallback, useMemo, useState } from "react";
import { Text, TextInput, View, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { getTrend } from "../../lib/api-recipe";
import { useAuth } from "../../context/AuthContext";
import { useFocusedRequest } from "../../hooks/useFocusedRequest";
import { RecipeCard } from "../../components/RecipeCard";
import { colors, textStyles } from "../../theme";

export default function Search() {
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const fetchTrend = useCallback(() => getTrend(token).then((res) => res.data), [token]);
  const { data, isLoading } = useFocusedRequest(fetchTrend);

  const filteredRecipes = useMemo(() => {
    const recipes = data ?? [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return recipes;
    return recipes.filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(normalized) ||
        recipe.description?.toLowerCase().includes(normalized) ||
        recipe.owner.username.toLowerCase().includes(normalized)
    );
  }, [data, query]);

  return (
    <View style={styles.screen}>
      <TextInput
        style={styles.inputBox}
        placeholder="レシピ名・投稿者で検索"
        value={query}
        onChangeText={setQuery}
      />
      {isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
          {filteredRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe}>
              <Text style={textStyles.text}>{recipe.owner.username}</Text>
            </RecipeCard>
          ))}
          {filteredRecipes.length === 0 ? <Text style={textStyles.text}>該当するレシピが見つかりませんでした。</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    gap: 20,
    backgroundColor: colors.surface,
  },
  scrollView: {
    flex: 1,
  },
  container: {
    alignContent: "center",
    gap: 20,
  },
  inputBox: {
    textAlign: "center",
    padding: 20,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    color: colors.onSurface,
  },
});
