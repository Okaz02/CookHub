import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { colors } from "../../theme";
import type { SearchResults as Results } from "../../hooks/useRecipeSearch";
import { EmptyState } from "../ui/EmptyState";
import { RecipeList } from "../recipe/RecipeList";
import { UserList } from "../user/UserList";

type Props = {
  active: boolean;
  results: Results | null;
  isLoading: boolean;
  error: string;
};

export function SearchResults({ active, results, isLoading, error }: Props) {
  if (!active) {
    return <EmptyState icon="search" title="レシピを探す" body="料理名や材料を入れるか、マイキッチンを選んでください" />;
  }
  const nothing = results !== null && results.recipes.length === 0 && results.users.length === 0;
  return (
    <>
      {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {results && results.users.length > 0 ? <UserList users={results.users} /> : null}
      {results ? <RecipeList recipes={results.recipes} /> : null}
      {nothing && !isLoading ? (
        <EmptyState icon="search-off" title="見つかりませんでした" body="言葉を変えるか、条件を減らしてみてください" />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  error: {
    fontSize: 13,
    color: colors.error,
    textAlign: "center",
  },
});
