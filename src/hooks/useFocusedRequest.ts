import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { toast } from "sonner-native";
import { errorReason } from "../lib/api";

type RequestState<T> = {
  data: T | null;
  isLoading: boolean;
};

export function useFocusedRequest<T>(requestOnFocus: (() => Promise<T>) | null, failureMessage: string) {
  const [requestState, setState] = useState<RequestState<T>>({ data: null, isLoading: requestOnFocus !== null });

  const runRequest = useCallback(() => {
    if (!requestOnFocus) {
      setState({ data: null, isLoading: false });
      return undefined;
    }

    let isCancelled = false;
    setState((previousState) => ({ ...previousState, isLoading: true }));
    requestOnFocus()
      .then((fetchedData) => {
        if (!isCancelled) setState({ data: fetchedData, isLoading: false });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setState({ data: null, isLoading: false });
        toast.error(failureMessage, { description: errorReason(error) });
      });

    return () => {
      isCancelled = true;
    };
  }, [requestOnFocus, failureMessage]);

  useFocusEffect(runRequest);

  const setData = useCallback((updateData: (prev: T | null) => T | null) => {
    setState((previousState) => ({ ...previousState, data: updateData(previousState.data) }));
  }, []);

  const { data, isLoading } = requestState;
  return { data, isLoading: isLoading && data === null, reload: runRequest, setData };
}
