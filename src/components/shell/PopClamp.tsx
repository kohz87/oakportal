"use client";

import { useEffect } from "react";

const MARGIN = 8;

// Keeps every open .pop menu inside the screen. A menu hangs from its button, so near either edge of a narrow screen
// it would run off; it is slid back in (8px margin) when it opens, when its size changes and when the window resizes.
export function PopClamp() {
  useEffect(() => {
    function fit(pop: HTMLElement) {
      pop.style.translate = "";
      const box = pop.getBoundingClientRect();
      let shift = 0;
      if (box.left < MARGIN) shift = MARGIN - box.left;
      else if (box.right > window.innerWidth - MARGIN) shift = window.innerWidth - MARGIN - box.right;
      if (shift) pop.style.translate = String(Math.round(shift)) + "px 0";
    }
    const sizes = new ResizeObserver((entries) => entries.forEach((entry) => fit(entry.target as HTMLElement)));
    function watch(node: Node) {
      if (!(node instanceof HTMLElement)) return;
      const pops = node.matches(".pop") ? [node] : [];
      node.querySelectorAll<HTMLElement>(".pop").forEach((pop) => pops.push(pop));
      pops.forEach((pop) => {
        fit(pop);
        sizes.observe(pop);
      });
    }
    const added = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(watch)));
    added.observe(document.body, { childList: true, subtree: true });
    const onResize = () => document.querySelectorAll<HTMLElement>(".pop").forEach(fit);
    window.addEventListener("resize", onResize);
    return () => {
      added.disconnect();
      sizes.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return null;
}
