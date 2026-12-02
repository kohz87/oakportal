"use client";

import type { RefObject } from "react";

/** The arrow at one end of a sideways-scrolling tab strip (phone width, or high zoom). It is a real button: it scrolls the strip a few tabs, for mouse and keyboard users. nav.css shows it only while that side still hides tabs. */
export function PriorityCue({ box, side }: { box: RefObject<HTMLElement | null>; side: "left" | "right" }) {
  const scroll = () => {
    const el = box.current;
    if (!el) return;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: (side === "left" ? -1 : 1) * Math.max(80, Math.round(el.clientWidth * 0.7)), behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <button type="button" className={"pn-cue pn-cue-" + (side === "left" ? "l" : "r")} aria-label={side === "left" ? "Earlier tabs" : "More tabs"} onClick={scroll}>
      <svg width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={side === "left" ? "M8 2L2 7l6 5" : "M2 2l6 5-6 5"} />
      </svg>
    </button>
  );
}
