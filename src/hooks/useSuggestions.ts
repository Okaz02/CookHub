import { useEffect, useRef, useState } from "react";

const SUGGESTION_DEBOUNCE_MS = 250;

// Fetches suggestions a moment after the text stops changing; `key` names what is being suggested.
export function useSuggestions(suggestionKind: string, searchText: string, fetchSuggestions: (searchText: string) => Promise<string[]>, isEnabled = true): string[] {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const fetchSuggestionsRef = useRef(fetchSuggestions);

  useEffect(() => {
    fetchSuggestionsRef.current = fetchSuggestions;
  });

  useEffect(() => {
    if (!isEnabled) return;
    let isCancelled = false;
    const debounceTimer = setTimeout(() => {
      fetchSuggestionsRef
        .current(searchText)
        .then((suggestionNames) => !isCancelled && setSuggestions(suggestionNames))
        .catch(() => {});
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      isCancelled = true;
      clearTimeout(debounceTimer);
    };
  }, [suggestionKind, searchText, isEnabled]);

  return isEnabled ? suggestions : [];
}
