import { useEffect, useState } from "react";
import { toast } from "sonner-native";
import { errorReason, type ListRange } from "../lib/api";
import { hasSearchCriteria, searchRecipes, type SearchFilters } from "../lib/api-recipe";
import { useNextParts } from "./usePagedRequest";

const SEARCH_DEBOUNCE_MS = 300;

type ShownSearch = {
  filters: SearchFilters;
  results: Awaited<ReturnType<typeof searchRecipes>>;
};

export function useRecipeSearch(filters: SearchFilters, accessToken: string) {
  const isSearchActive = hasSearchCriteria(filters);
  const [shownSearch, setShownSearch] = useState<ShownSearch | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const searchResults = isSearchActive && shownSearch ? shownSearch.results : null;

  useEffect(() => {
    if (!isSearchActive) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      setIsLoading(true);
      searchRecipes(filters, {}, accessToken)
        .then((results) => !isCancelled && setShownSearch({ filters, results }))
        .catch((error: unknown) => {
          if (isCancelled) return;
          setShownSearch(null);
          toast.error("検索できませんでした。", { description: errorReason(error) });
        })
        .finally(() => !isCancelled && setIsLoading(false));
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [isSearchActive, filters, accessToken]);

  const nextPartOf = useNextParts(
    searchResults,
    shownSearch && ((range: ListRange<"recipes">) => searchRecipes(shownSearch.filters, range, accessToken)),
    (update) =>
      setShownSearch((latestSearch) => (latestSearch && latestSearch.filters === shownSearch?.filters ? { ...latestSearch, results: update(latestSearch.results) } : latestSearch))
  );

  return { isSearchActive, searchResults, isLoading, nextPart: nextPartOf("recipes") };
}
