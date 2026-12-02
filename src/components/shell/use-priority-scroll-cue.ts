"use client";

import { useEffect, type RefObject } from "react";
import { priorityScrollEdges } from "./priority-scroll-edges";

/** On a phone the strip scrolls sideways: mark which sides still hide tabs (data-more-l, data-more-r) so nav.css can draw a fade and arrow there. */
export function usePriorityScrollCue(box: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => {
      const scrolls = getComputedStyle(el).overflowX === "auto";
      const edges = scrolls ? priorityScrollEdges(el.scrollLeft, el.clientWidth, el.scrollWidth) : { left: false, right: false };
      el.style.setProperty("--pn-gap", getComputedStyle(el).columnGap.replace("normal", "0px"));
      if (edges.left) el.dataset.moreL = "";
      else delete el.dataset.moreL;
      if (edges.right) el.dataset.moreR = "";
      else delete el.dataset.moreR;
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const sizes = new ResizeObserver(update);
    sizes.observe(el);
    el.querySelectorAll(".pn-i").forEach((item) => sizes.observe(item));
    const watch = new MutationObserver(update);
    watch.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      el.removeEventListener("scroll", update);
      sizes.disconnect();
      watch.disconnect();
    };
  }, [box]);
}
