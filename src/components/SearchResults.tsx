import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { colors } from "../theme";
import type { SearchResults as Results } from "../hooks/useRecipeSearch";
import { RecipeList } from "./RecipeList";
import { UserList } from "./UserList";

type Props = {
  active: boolean;
  results: Results | null;
  isLoading: boolean;
  error: string;
};

export function SearchResults({ active, results, isLoading, error }: Props) {
  if (!active) {
    return <Text style={styles.message}>キーワードを入れるか、マイキッチンを選ぶか、条件で絞り込んでください。</Text>;
  }
  const nothing = results !== null && results.recipes.length === 0 && results.users.length === 0;
  return (
    <>
      {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {error ? <Text style={styles.message}>{error}</Text> : null}
      {results && results.users.length > 0 ? <UserList users={results.users} /> : null}
      {results ? <RecipeList recipes={results.recipes} /> : null}
      {nothing && !isLoading ? <Text style={styles.message}>条件に合うレシピは見つかりませんでした。</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
