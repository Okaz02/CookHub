import { ActivityIndicator } from "react-native";
import { colors } from "../../theme";
import type { RecipeAndUserSearchResults } from "../../lib/api-recipe";
import { EmptyState } from "../ui/EmptyState";
import { RecipeList } from "../recipe/RecipeList";
import { UserList } from "../user/UserList";

type Props = {
  isSearchActive: boolean;
  searchResults: RecipeAndUserSearchResults | null;
  isLoading: boolean;
};

export function SearchResults({ isSearchActive, searchResults, isLoading }: Props) {
  if (!isSearchActive) {
    return <EmptyState icon="search">レシピを探す</EmptyState>;
  }
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;
  return (
    <>
      {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {searchResults && searchResults.users.length > 0 ? <UserList users={searchResults.users} /> : null}
      {searchResults ? <RecipeList recipes={searchResults.recipes} /> : null}
      {hasNoMatches && !isLoading ? (
        <EmptyState icon="search-off">見つかりませんでした</EmptyState>
      ) : null}
    </>
  );
}
