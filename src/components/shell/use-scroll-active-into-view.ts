"use client";

import { useEffect, useRef } from "react";

/**
 * Ref for a strip that scrolls sideways on a narrow screen: when `key` changes the active item (the first match of
 * `selector`) is brought to the middle of the strip, without moving the page. The strip then settles on the left edge of an
 * item where it can, and it marks itself data-start / data-end so the stylesheet fades only the edge that has more behind it.
 */
export function useScrollActiveIntoView<T extends HTMLElement>(selector: string, key: string) {
  const strip = useRef<T>(null);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const mark = () => {
      el.dataset.start = String(el.scrollLeft <= 1);
      el.dataset.end = String(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
    };
    const on = el.querySelector<HTMLElement>(selector);
    if (on && el.scrollWidth > el.clientWidth) {
      // Measured against the strip itself, so a side dock or other offset parent does not skew it.
      const left = el.getBoundingClientRect().left;
      const start = on.getBoundingClientRect().left - left + el.scrollLeft;
      const target = start - (el.clientWidth - on.offsetWidth) / 2;
      const fade = 32;
      const edges = Array.from(el.children, (kid) => kid.getBoundingClientRect().left - left + el.scrollLeft);
      const fits = (edge: number) => start + on.offsetWidth <= edge + el.clientWidth - fade;
      el.scrollLeft = edges.find((candidate) => candidate >= target - 1 && fits(candidate)) ?? target;
    }
    mark();
    el.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    return () => {
      el.removeEventListener("scroll", mark);
      window.removeEventListener("resize", mark);
    };
  }, [selector, key]);
  return strip;
}
