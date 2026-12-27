import { useEffect, useEffectEvent, useState } from "react";

const SUGGESTION_DEBOUNCE_MS = 250;

export function useSuggestions(searchText: string, fetchSuggestions: (searchText: string) => Promise<string[]>): string[] {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const fetchLatestSuggestions = useEffectEvent(fetchSuggestions);

  useEffect(() => {
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      fetchLatestSuggestions(searchText)
        .then((suggestionNames) => !isCancelled && setSuggestions(suggestionNames))
        .catch(() => {});
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [searchText]);

  return suggestions;
}
