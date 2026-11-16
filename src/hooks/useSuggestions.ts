import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 250;

// Fetches suggestions a moment after the text stops changing; `key` names what is being suggested.
export function useSuggestions(key: string, q: string, fetch: (q: string) => Promise<string[]>, enabled = true): string[] {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const fetchRef = useRef(fetch);

  useEffect(() => {
    fetchRef.current = fetch;
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchRef
        .current(q)
        .then((names) => !cancelled && setSuggestions(names))
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, q, enabled]);

  return enabled ? suggestions : [];
}
