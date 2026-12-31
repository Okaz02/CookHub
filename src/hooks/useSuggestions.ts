import { useEffect, useEffectEvent, useState } from "react";

const SUGGESTION_DEBOUNCE_MS = 250;

export function useSuggestions<T>(searchText: string, fetchSuggestions: (searchText: string) => Promise<T[]>): T[] {
  const [suggestions, setSuggestions] = useState<T[]>([]);
  const fetchLatestSuggestions = useEffectEvent(fetchSuggestions);

  useEffect(() => {
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      fetchLatestSuggestions(searchText)
        .then((foundSuggestions) => !isCancelled && setSuggestions(foundSuggestions))
        .catch((error: unknown) => console.warn("候補を読み込めませんでした。", error));
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [searchText]);

  return suggestions;
}
