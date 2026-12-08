import { useEffect, useState } from "react";
import { hasSearchCriteria, searchRecipes, type Recipe, type SearchFilters } from "../lib/api-recipe";
import { searchUsers, type UserSummary } from "../lib/api-user";

const SEARCH_DEBOUNCE_MS = 300;

export type RecipeAndUserSearchResults = { recipes: Recipe[]; users: UserSummary[] };

// Searches recipes (and users, when there is a keyword) a moment after the filters stop changing.
export function useRecipeSearch(filters: SearchFilters, token: string | null) {
  const isSearchActive = hasSearchCriteria(filters);
  const [searchResults, setResults] = useState<RecipeAndUserSearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setError] = useState("");

  useEffect(() => {
    if (!isSearchActive) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      setIsLoading(true);
      setError("");
      const keyword = filters.searchText.trim();
      Promise.all([
        searchRecipes(filters, token).then((apiResponse) => apiResponse.data),
        keyword ? searchUsers(keyword).then((apiResponse) => apiResponse.data) : Promise.resolve<UserSummary[]>([]),
      ])
        .then(([recipes, users]) => !isCancelled && setResults({ recipes, users }))
        .catch(() => !isCancelled && setError("検索に失敗しました。"))
        .finally(() => !isCancelled && setIsLoading(false));
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [isSearchActive, filters, token]);

  return { isSearchActive, searchResults: isSearchActive ? searchResults : null, isLoading, errorMessage: isSearchActive ? errorMessage : "" };
}
