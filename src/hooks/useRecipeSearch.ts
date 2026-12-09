import { useEffect, useState } from "react";
import { hasSearchCriteria, searchRecipes, type RecipeAndUserSearchResults, type SearchFilters } from "../lib/api-recipe";

const SEARCH_DEBOUNCE_MS = 300;

// Searches recipes (and users, when there is a keyword) in one request a moment after the filters stop changing.
export function useRecipeSearch(filters: SearchFilters, accessToken: string | null) {
  const isSearchActive = hasSearchCriteria(filters);
  const [searchResults, setResults] = useState<RecipeAndUserSearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState<unknown>(null);

  useEffect(() => {
    if (!isSearchActive) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      setIsLoading(true);
      setSearchError(null);
      searchRecipes(filters, accessToken)
        .then((apiResponse) => !isCancelled && setResults(apiResponse.data))
        .catch((error: unknown) => !isCancelled && setSearchError(error))
        .finally(() => !isCancelled && setIsLoading(false));
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [isSearchActive, filters, accessToken]);

  return { isSearchActive, searchResults: isSearchActive ? searchResults : null, isLoading, searchError: isSearchActive ? searchError : null };
}
