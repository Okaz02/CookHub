import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

type RequestState<T> = {
  data: T | null;
  error: unknown;
  isLoading: boolean;
};

export function useFocusedRequest<T>(fetcher: (() => Promise<T>) | null) {
  const [state, setState] = useState<RequestState<T>>({ data: null, error: null, isLoading: fetcher !== null });

  const load = useCallback(() => {
    if (!fetcher) {
      setState({ data: null, error: null, isLoading: false });
      return undefined;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, error: null, isLoading: true }));
    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, error: null, isLoading: false });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ data: null, error, isLoading: false });
      });

    return () => {
      cancelled = true;
    };
  }, [fetcher]);

  useFocusEffect(load);

  const reload = useCallback(() => {
    load();
  }, [load]);

  const setData = useCallback((update: (prev: T | null) => T | null) => {
    setState((prev) => ({ ...prev, data: update(prev.data) }));
  }, []);

  return { ...state, reload, setData };
}
