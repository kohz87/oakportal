import { scrollToShow } from "@/lib/scroll/scroll-to-show";
import { sightBand } from "./sight-band";

// Scrolls the page until a box can be read between the bars of an editor (scroll-to-show.ts); not at all when it can.
export function bringIntoSight(box: { top: number; bottom: number } | null, smooth = false): void {
  const by = box ? scrollToShow(box, sightBand()) : 0;
  if (Math.abs(by) < 1) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: by, behavior: smooth && !calm ? "smooth" : "instant" });
}
