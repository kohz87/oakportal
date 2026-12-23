"use client";

import { useCallback, useRef, useState } from "react";

// State whose newest value can be read at any moment (latest), also between two renders: an answer typed while a reply of the server comes in must not be lost.
export function useLatest<T>(start: () => T): { value: T; latest: () => T; change: (next: (now: T) => T) => T } {
  const [value, setValue] = useState(start);
  const ref = useRef(value);
  const latest = useCallback(() => ref.current, []);
  const change = useCallback((next: (now: T) => T) => {
    ref.current = next(ref.current);
    setValue(ref.current);
    return ref.current;
  }, []);
  return { value, latest, change };
}
