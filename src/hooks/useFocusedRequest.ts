import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

type RequestState<T> = {
  data: T | null;
  error: unknown;
  isLoading: boolean;
};

export function useFocusedRequest<T>(requestOnFocus: (() => Promise<T>) | null) {
  const [requestState, setState] = useState<RequestState<T>>({ data: null, error: null, isLoading: requestOnFocus !== null });

  const runRequest = useCallback(() => {
    if (!requestOnFocus) {
      setState({ data: null, error: null, isLoading: false });
      return undefined;
    }

    let isCancelled = false;
    setState((previousState) => ({ ...previousState, error: null, isLoading: true }));
    requestOnFocus()
      .then((fetchedData) => {
        if (!isCancelled) setState({ data: fetchedData, error: null, isLoading: false });
      })
      .catch((error: unknown) => {
        if (!isCancelled) setState({ data: null, error, isLoading: false });
      });

    return () => {
      isCancelled = true;
    };
  }, [requestOnFocus]);

  useFocusEffect(runRequest);

  const reload = useCallback(() => {
    runRequest();
  }, [runRequest]);

  const setData = useCallback((updateData: (prev: T | null) => T | null) => {
    setState((previousState) => ({ ...previousState, data: updateData(previousState.data) }));
  }, []);

  return { ...requestState, reload, setData };
}
