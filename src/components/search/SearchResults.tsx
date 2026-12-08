import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { colors } from "../../theme";
import type { RecipeAndUserSearchResults } from "../../hooks/useRecipeSearch";
import { EmptyState } from "../ui/EmptyState";
import { RecipeList } from "../recipe/RecipeList";
import { UserList } from "../user/UserList";

type Props = {
  isSearchActive: boolean;
  searchResults: RecipeAndUserSearchResults | null;
  isLoading: boolean;
  errorMessage: string;
};

export function SearchResults({ isSearchActive, searchResults, isLoading, errorMessage }: Props) {
  if (!isSearchActive) {
    return <EmptyState icon="search" title="レシピを探す" body="料理名や材料を入れるか、マイキッチンを選んでください" />;
  }
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;
  return (
    <>
      {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      {searchResults && searchResults.users.length > 0 ? <UserList users={searchResults.users} /> : null}
      {searchResults ? <RecipeList recipes={searchResults.recipes} /> : null}
      {hasNoMatches && !isLoading ? (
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
