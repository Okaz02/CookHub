import { useCallback, useEffect, useRef, useState } from "react";

// Lets a tap on a suggestion land before the blur hides the list.
const BLUR_DELAY_MS = 200;

// Whether a field is focused, cleared a moment after blur so taps on its chips still register.
export function useDelayedBlur(isInitiallyFocused = false) {
  const [isFocused, setIsFocused] = useState(isInitiallyFocused);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelPendingBlur = useCallback(() => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    blurTimerRef.current = null;
  }, []);

  const focus = useCallback(() => {
    cancelPendingBlur();
    setIsFocused(true);
  }, [cancelPendingBlur]);

  const blurAfterDelay = useCallback(() => {
    cancelPendingBlur();
    blurTimerRef.current = setTimeout(() => setIsFocused(false), BLUR_DELAY_MS);
  }, [cancelPendingBlur]);

  const clearFocusNow = useCallback(() => {
    cancelPendingBlur();
    setIsFocused(false);
  }, [cancelPendingBlur]);

  useEffect(() => cancelPendingBlur, [cancelPendingBlur]);

  return { isFocused, focus, blurAfterDelay, clearFocusNow };
}
