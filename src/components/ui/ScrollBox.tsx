"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export interface ScrollBoxProps {
  /** The width in px the table needs for its columns (--t-need). */
  need: number;
  children: ReactNode;
}

// The box of a table whose columns may need more room than its card has. When the box really is narrower than the table needs,
// it marks itself data-cards and the table shows one card per row (table-cards.css) instead of scrolling sideways. A table that
// fits, at any window width, stays a table.
export function ScrollBox({ need, children }: ScrollBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [cards, setCards] = useState(false);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setCards(box.clientWidth < need);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    return () => watcher.disconnect();
  }, [need]);
  return (
    <div ref={ref} className="t-scroll" data-cards={cards ? "" : undefined} style={{ "--t-need": need + "px" } as CSSProperties}>
      {children}
    </div>
  );
}
