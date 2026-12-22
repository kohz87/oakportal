"use client";

import { useEffect, useRef } from "react";

// A wizard's Back or Next button is gone (or was switched off while saving) once the other step shows, which drops keyboard focus to
// the page. Call wentBack() from Back and wentNext() from Next, and put areaRef round the step: its heading then takes focus. A button
// that keeps focus keeps it. `preferred` picks the heading to use when the step has it (a step whose first card is not the main one).
export function useFocusHeadingAfterBack<T extends HTMLElement = HTMLElement>(step: number, busy: boolean, preferred?: string) {
  const areaRef = useRef<T>(null);
  const from = useRef<{ step: number; way: "back" | "next" } | null>(null);
  useEffect(() => {
    const left = from.current;
    if (left === null || busy || (left.way === "back" ? step >= left.step : step <= left.step)) return;
    from.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !active.hasAttribute("disabled")) return;
    const area = areaRef.current;
    const heading = (preferred ? area?.querySelector<HTMLElement>(preferred) : null) ?? area?.querySelector<HTMLElement>("h2, h3");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [step, busy, preferred]);
  return {
    areaRef,
    wentBack: () => void (from.current = { step, way: "back" }),
    wentNext: () => void (from.current = { step, way: "next" }),
  };
}
