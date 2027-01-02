import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { toast } from "sonner-native";
import { errorReason } from "@/lib/api";

type FocusRequest<T> = (shownData: T | null) => Promise<T>;

type RequestState<T> = {
  request: FocusRequest<T> | null;
  data: T | null;
  isLoading: boolean;
};

const replaceShownData = <T>(answer: T) => answer;

export function useFocusedRequest<T>(
  requestOnFocus: FocusRequest<T> | null,
  failureMessage: string,
  joinAnswer: (answer: T, shownData: T | null) => T = replaceShownData
) {
  const [requestState, setState] = useState<RequestState<T>>({ request: requestOnFocus, data: null, isLoading: requestOnFocus !== null });
  const latestState = useRef(requestState);
  const cancelLatestRun = useRef(() => {});

  useEffect(() => {
    latestState.current = requestState;
  }, [requestState]);

  const runRequest = useCallback(() => {
    cancelLatestRun.current();
    if (!requestOnFocus) {
      setState({ request: null, data: null, isLoading: false });
      return undefined;
    }

    let isCancelled = false;
    cancelLatestRun.current = () => {
      isCancelled = true;
    };
    const shownDataIn = (state: RequestState<T>) => (state.request === requestOnFocus ? state.data : null);
    setState((previousState) => ({ request: requestOnFocus, data: shownDataIn(previousState), isLoading: true }));
    requestOnFocus(shownDataIn(latestState.current))
      .then((answer) => {
        if (!isCancelled) setState((previousState) => ({ request: requestOnFocus, data: joinAnswer(answer, shownDataIn(previousState)), isLoading: false }));
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setState((previousState) => ({ ...previousState, isLoading: false }));
        toast.error(failureMessage, { description: errorReason(error) });
      });

    return cancelLatestRun.current;
  }, [requestOnFocus, failureMessage, joinAnswer]);

  useFocusEffect(runRequest);

  const setData = useCallback(
    (updateData: (prev: T | null) => T | null) => {
      setState((previousState) => (previousState.request === requestOnFocus ? { ...previousState, data: updateData(previousState.data) } : previousState));
    },
    [requestOnFocus]
  );

  const { request, data, isLoading } = requestState;
  const isAboutToLoad = requestOnFocus !== null && request !== requestOnFocus;
  return { data, isLoading: (isLoading || isAboutToLoad) && data === null, reload: runRequest, setData };
}
