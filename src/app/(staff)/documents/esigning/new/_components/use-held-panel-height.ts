"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

export interface HeldPanelHeight {
  ref: RefObject<HTMLDivElement | null>;
  /** The minimum height to hold while the new tab loads (applied at once: no transition); undefined when nothing is held, so only the release animates. */
  style: CSSProperties | undefined;
  /** Releases the hold once the new tab has its content. Stable between renders. */
  settle: () => void;
}

// Keeps a tab panel as tall as the tab it replaces until the new tab has its content, so the bar and cards below do not jump when the tab
// changes. The height is read at the moment of the switch (the old tab is still on screen then), so it is never stale; the hold is dropped
// when the panel's width changes (a resize or a phone turn).
export function useHeldPanelHeight(switchKey: string): HeldPanelHeight {
  const ref = useRef<HTMLDivElement | null>(null);
  const width = useRef(0);
  const [seen, setSeen] = useState(switchKey);
  const [held, setHeld] = useState<number | null>(null);
  // A new tab: hold the height the panel has right now. Set during render so the first render of the new tab already has the hold.
  if (seen !== switchKey) {
    setSeen(switchKey);
    setHeld(ref.current?.offsetHeight || null);
  }
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    width.current = el.offsetWidth;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width.current) return;
      width.current = el.offsetWidth;
      setHeld(null);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const settle = useRef(() => setHeld(null)).current;
  return { ref, style: held ? { minHeight: held, transition: "none" } : undefined, settle };
}
