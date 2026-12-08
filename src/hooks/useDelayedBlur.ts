import { useCallback, useEffect, useRef, useState } from "react";

// Lets a tap on a suggestion land before the blur hides the list.
const BLUR_DELAY_MS = 200;

// Which field is focused, cleared a moment after blur so taps on its chips still register.
export function useDelayedBlur<T>() {
  const [focusedField, setFocusedField] = useState<T | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPendingBlur = useCallback(() => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    blurTimerRef.current = null;
  }, []);

  const focusField = useCallback(
    (field: T) => {
      cancelPendingBlur();
      setFocusedField(field);
    },
    [cancelPendingBlur]
  );

  const blurAfterDelay = useCallback(() => {
    cancelPendingBlur();
    blurTimerRef.current = setTimeout(() => setFocusedField(null), BLUR_DELAY_MS);
  }, [cancelPendingBlur]);

  const clearFocusNow = useCallback(() => {
    cancelPendingBlur();
    setFocusedField(null);
  }, [cancelPendingBlur]);

  useEffect(() => cancelPendingBlur, [cancelPendingBlur]);

  return { focusedField, focusField, blurAfterDelay, cancelPendingBlur, clearFocusNow };
}
