"use client";

import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";

/**
 * Priority+ fit for a one-line strip. Every item stays rendered (the hidden ones are only moved out of sight, so their
 * widths can still be measured); this returns the indexes that do not fit and belong in the "More" menu. The active item
 * always stays visible. (On a phone nav.css shows every tab and the strip scrolls sideways instead; the measuring still runs.)
 */
export function usePriorityFit(box: RefObject<HTMLElement | null>, count: number, active: number): readonly number[] {
  const [off, setOff] = useState<readonly number[]>([]);
  const measure = useCallback(() => {
    const el = box.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const kids = Array.from(el.querySelectorAll<HTMLElement>(".pn-i"), (kid) => kid.firstElementChild as HTMLElement | null);
    const more = el.querySelector<HTMLElement>(":scope > .pn-more");
    const style = getComputedStyle(el);
    const parentStyle = getComputedStyle(parent);
    const num = (value: string) => parseFloat(value) || 0;
    const room =
      parent.clientWidth - num(parentStyle.paddingLeft) - num(parentStyle.paddingRight) -
      (el.offsetWidth - el.clientWidth) - num(style.paddingLeft) - num(style.paddingRight);
    if (room <= 0 || kids.some((kid) => !kid)) return;
    const gap = num(style.columnGap);
    const widths = kids.map((kid) => (kid as HTMLElement).getBoundingClientRect().width);
    const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
    let next: number[] = [];
    if (total > room + 0.5) {
      const budget = room - (more?.getBoundingClientRect().width ?? 0) - gap;
      const shown = new Set<number>();
      let used = 0;
      if (active >= 0 && active < widths.length) {
        shown.add(active);
        used = widths[active] ?? 0;
      }
      for (let index = 0; index < widths.length; index += 1) {
        if (index === active) continue;
        const need = used + (shown.size ? gap : 0) + (widths[index] ?? 0);
        if (need > budget) break;
        shown.add(index);
        used = need;
      }
      next = widths.map((_, index) => index).filter((index) => !shown.has(index));
    }
    el.dataset.ready = "1";
    setOff((prev) => (prev.join() === next.join() ? prev : next));
  }, [box, active]);

  // Measure when the items or the active tab change, then only when the space or the items' own size or text changes
  // (not on every render, so typing elsewhere in the page costs nothing).
  useLayoutEffect(() => {
    measure();
  }, [measure, count]);
  useEffect(() => {
    const el = box.current;
    if (!el?.parentElement) return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(el.parentElement);
    el.querySelectorAll(".pn-i").forEach((item) => sizes.observe(item.firstElementChild ?? item));
    const texts = new MutationObserver(measure);
    texts.observe(el, { childList: true, characterData: true, subtree: true });
    void document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => {
      sizes.disconnect();
      texts.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [box, measure, count]);
  return off;
}
