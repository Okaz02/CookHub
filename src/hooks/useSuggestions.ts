import { useEffect, useEffectEvent, useState } from "react";

const SUGGESTION_DEBOUNCE_MS = 250;

export function useSuggestions<T>(searchText: string | null, fetchSuggestions: (searchText: string) => Promise<T[]>, notifyFailure: (error: unknown) => void): T[] | null {
  const [suggestions, setSuggestions] = useState<T[] | null>(null);
  const fetchLatestSuggestions = useEffectEvent(fetchSuggestions);
  const notifyLatestFailure = useEffectEvent(notifyFailure);

  useEffect(() => {
    if (searchText === null) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      fetchLatestSuggestions(searchText)
        .then((foundSuggestions) => !isCancelled && setSuggestions(foundSuggestions))
        .catch((error: unknown) => {
          if (isCancelled) return;
          setSuggestions(null);
          notifyLatestFailure(error);
        });
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [searchText]);

  return suggestions;
}
