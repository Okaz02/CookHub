import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { toast } from "sonner-native";
import { errorReason } from "../lib/api";

type RequestState<T> = {
  request: (() => Promise<T>) | null;
  data: T | null;
  isLoading: boolean;
};

export function useFocusedRequest<T>(requestOnFocus: (() => Promise<T>) | null, failureMessage: string) {
  const [requestState, setState] = useState<RequestState<T>>({ request: requestOnFocus, data: null, isLoading: requestOnFocus !== null });

  const runRequest = useCallback(() => {
    if (!requestOnFocus) {
      setState({ request: null, data: null, isLoading: false });
      return undefined;
    }

    let isCancelled = false;
    setState((previousState) => ({
      request: requestOnFocus,
      data: previousState.request === requestOnFocus ? previousState.data : null,
      isLoading: true,
    }));
    requestOnFocus()
      .then((fetchedData) => {
        if (!isCancelled) setState({ request: requestOnFocus, data: fetchedData, isLoading: false });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setState((previousState) => ({ ...previousState, isLoading: false }));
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
