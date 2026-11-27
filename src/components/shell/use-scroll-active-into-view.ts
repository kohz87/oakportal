"use client";

import { useEffect, useRef } from "react";

/**
 * Ref for a strip that scrolls sideways on a narrow screen: when `key` changes the active item (the first match of
 * `selector`) is brought to the middle of the strip, without moving the page.
 */
export function useScrollActiveIntoView<T extends HTMLElement>(selector: string, key: string) {
  const strip = useRef<T>(null);
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>(selector);
    if (!el || !on || el.scrollWidth <= el.clientWidth) return;
    // Measured against the strip itself, so a side dock or other offset parent does not skew it.
    const start = on.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    el.scrollLeft = start - (el.clientWidth - on.offsetWidth) / 2;
  }, [selector, key]);
  return strip;
}
