import { useCallback, useEffect, useRef, useState } from "react";

// Lets a tap on a suggestion land before the blur hides the list.
const BLUR_DELAY_MS = 200;

// Which field is focused, cleared a moment after blur so taps on its chips still register.
export function useDelayedBlur<T>() {
  const [focused, setFocused] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const keep = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const focus = useCallback(
    (value: T) => {
      keep();
      setFocused(value);
    },
    [keep]
  );

  const blur = useCallback(() => {
    keep();
    timer.current = setTimeout(() => setFocused(null), BLUR_DELAY_MS);
  }, [keep]);

  const close = useCallback(() => {
    keep();
    setFocused(null);
  }, [keep]);

  useEffect(() => keep, [keep]);

  return { focused, focus, blur, keep, close };
}
