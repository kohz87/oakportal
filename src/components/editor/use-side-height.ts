"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

// Keeps the height of a column on it as --side-h, so that the stylesheet can let the column follow the page: from its top when it fits the screen, else from its foot.
export function useSideHeight(): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const side = ref.current;
    if (!side) return;
    const observer = new ResizeObserver(() => side.style.setProperty("--side-h", side.offsetHeight + "px"));
    observer.observe(side);
    return () => observer.disconnect();
  }, []);
  return ref;
}
