"use client";

import { useEffect } from "react";
import { stickyBarHeight } from "./sticky-bar-height";

// Publishes the height of the sticky top bar as --top-h on the page (0 when the bar scrolls with the page), so the Ask Score
// side sheet, the sticky side cards and the editor toolbar can start just below it.
export function TopBarHeight() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>("header.top");
    if (!bar) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--top-h", stickyBarHeight(getComputedStyle(bar).position, bar.offsetHeight) + "px");
    publish();
    const watch = new ResizeObserver(publish);
    watch.observe(bar);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--top-h");
    };
  }, []);
  return null;
}
