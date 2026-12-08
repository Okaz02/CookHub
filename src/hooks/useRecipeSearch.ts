import { useEffect, useState } from "react";
import { hasSearchCriteria, searchRecipes, type Recipe, type SearchFilters } from "../lib/api-recipe";
import { searchUsers, type UserSummary } from "../lib/api-user";

const DEBOUNCE_MS = 300;

export type SearchResults = { recipes: Recipe[]; users: UserSummary[] };

// Searches recipes (and users, when there is a keyword) a moment after the filters stop changing.
export function useRecipeSearch(filters: SearchFilters, token: string | null) {
  const active = hasSearchCriteria(filters);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setIsLoading(true);
      setError("");
      const q = filters.searchText.trim();
      Promise.all([
        searchRecipes(filters, token).then((res) => res.data),
        q ? searchUsers(q).then((res) => res.data) : Promise.resolve<UserSummary[]>([]),
      ])
        .then(([recipes, users]) => !cancelled && setResults({ recipes, users }))
        .catch(() => !cancelled && setError("検索に失敗しました。"))
        .finally(() => !cancelled && setIsLoading(false));
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, filters, token]);

  return { active, results: active ? results : null, isLoading, error: active ? error : "" };
}
