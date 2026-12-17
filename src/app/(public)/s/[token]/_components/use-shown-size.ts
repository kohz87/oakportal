"use client";

import { useEffect, useState, type RefObject } from "react";
import type { PageSize } from "../_lib/signing-model";

// An element's size on screen in CSS pixels, kept up to date. Undefined until measured, while it is hidden, and without
// ResizeObserver (old browsers).
export function useShownSize(ref: RefObject<HTMLElement | null>): PageSize | undefined {
  const [size, setSize] = useState<PageSize>();

  useEffect(() => {
    const element = ref.current;
    if (typeof ResizeObserver === "undefined" || !element) return;
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element;
      setSize(width > 0 && height > 0 ? { width, height } : undefined);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}
