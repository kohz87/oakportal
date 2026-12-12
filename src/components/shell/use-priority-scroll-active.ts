"use client";

import { useEffect, type RefObject } from "react";
import { priorityScrollLeft } from "./priority-scroll-left";

/** The scroll arrows cover up to 44px at each end of the strip (32px on desktop, 44px on touch). */
const ARROW_INSET = 44;

/** On a phone the strip scrolls sideways: keep the current tab in view when the page opens or the tab changes. Does nothing while every tab fits. */
export function usePriorityScrollActive(box: RefObject<HTMLElement | null>, active: number): void {
  useEffect(() => {
    const el = box.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const tab = el.querySelectorAll<HTMLElement>(".pn-i")[active]?.firstElementChild;
    if (!tab) return;
    const at = tab.getBoundingClientRect();
    const frame = el.getBoundingClientRect();
    el.scrollLeft = priorityScrollLeft(el.scrollLeft, frame.left, frame.width, at.left, at.width, ARROW_INSET);
  }, [box, active]);
}
