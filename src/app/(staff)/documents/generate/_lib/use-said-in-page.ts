import { useEffect, useState, type RefObject } from "react";
import { isSaidIn } from "./is-said-in";

// Whether the page shows these words now, so that a line that says them too can be shorter. False until it is sure: whoever asks then says it whole (docs/INVARIANTS.md).
export function useSaidInPage(area: RefObject<HTMLElement | null>, words: string | undefined): boolean {
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    const root = area.current;
    if (!root || !words) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      setFound(isSaidIn(root, words) ? words : null);
    };
    const soon = () => void (frame ||= requestAnimationFrame(look));
    soon();
    // A group that is folded, the other pane of a phone, a card that comes or goes.
    const watch = new MutationObserver(soon);
    watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["open", "class", "hidden", "data-view"] });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", soon);
    };
  }, [area, words]);
  return words !== undefined && found === words;
}
