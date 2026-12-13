"use client";

import { useEffect, type RefObject } from "react";

// Measures the sticky header and the tabs and zoom bar under it, whose heights change with the width and with notices, and
// sets them as --sgn-head-h and --sgn-top on the page, so jumps and the page list stop below them.
export function useStickyOffsets(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = ref.current;
    const head = root?.querySelector<HTMLElement>(".sgn-head");
    if (!root || !head || typeof ResizeObserver === "undefined") return;
    const bar = root.querySelector<HTMLElement>(".sgn-bar");
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--sgn-head-h", head.offsetHeight + "px");
      root.style.setProperty("--sgn-top", head.offsetHeight + (bar?.offsetHeight ?? 0) + "px");
    });
    observer.observe(head);
    if (bar) observer.observe(bar);
    return () => observer.disconnect();
  }, [ref]);
}
