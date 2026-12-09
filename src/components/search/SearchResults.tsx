import { ActivityIndicator } from "react-native";
import { colors } from "../../theme";
import type { RecipeAndUserSearchResults } from "../../lib/api-recipe";
import { EmptyState } from "../ui/EmptyState";
import { ErrorNotice } from "../ui/ErrorNotice";
import { errorReason } from "../../lib/api";
import { RecipeList } from "../recipe/RecipeList";
import { UserList } from "../user/UserList";

type Props = {
  isSearchActive: boolean;
  searchResults: RecipeAndUserSearchResults | null;
  isLoading: boolean;
  searchError: unknown;
};

export function SearchResults({ isSearchActive, searchResults, isLoading, searchError }: Props) {
  if (!isSearchActive) {
    return <EmptyState icon="search" title="レシピを探す" body="料理名や材料を入れるか、マイキッチンを選んでください" />;
  }
  const hasNoMatches = searchResults !== null && searchResults.recipes.length === 0 && searchResults.users.length === 0;
  return (
    <>
      {isLoading ? <ActivityIndicator color={colors.roastedBean} /> : null}
      {searchError ? <ErrorNotice message="検索できませんでした。" detail={errorReason(searchError)} /> : null}
      {searchResults && searchResults.users.length > 0 ? <UserList users={searchResults.users} /> : null}
      {searchResults ? <RecipeList recipes={searchResults.recipes} /> : null}
      {hasNoMatches && !isLoading ? (
        <EmptyState icon="search-off" title="見つかりませんでした" body="言葉を変えるか、条件を減らしてみてください" />
      ) : null}
    </>
  );
}
