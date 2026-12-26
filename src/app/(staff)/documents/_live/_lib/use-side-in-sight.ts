import { useEffect, type RefObject } from "react";

// Room for the bar at the foot under the column.
const FOOT = 110;

// Marks the column beside the page while all of it fits on the screen, so that it can stay in sight as the page scrolls (.live-side[data-fits]); a longer one goes with the page, so
// nothing of it is ever cut off. A box somebody is in stays where it was on the screen when that changes.
export function useSideInSight(side: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const column = side.current;
    if (!column) return;
    const settle = () => {
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 0;
      const fits = column.scrollHeight <= window.innerHeight - top - 16 - FOOT;
      if (fits === column.hasAttribute("data-fits")) return;
      const box = column.contains(document.activeElement) ? document.activeElement : null;
      const before = box?.getBoundingClientRect().top ?? 0;
      column.toggleAttribute("data-fits", fits);
      if (box) window.scrollBy(0, box.getBoundingClientRect().top - before);
    };
    const watch = new ResizeObserver(settle);
    watch.observe(column);
    window.addEventListener("resize", settle);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", settle);
    };
  }, [side]);
}
