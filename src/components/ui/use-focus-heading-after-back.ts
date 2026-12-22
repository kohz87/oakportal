"use client";

import { useEffect, useRef } from "react";

// A wizard's Back button is gone (or switched off) once the step before shows, which drops keyboard focus to the page. Call wentBack()
// from Back and put areaRef round the step: its heading then takes focus. A Back button that stays keeps it.
export function useFocusHeadingAfterBack<T extends HTMLElement = HTMLElement>(step: number, busy: boolean) {
  const areaRef = useRef<T>(null);
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (from.current === null || busy || step >= from.current) return;
    from.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && !active.hasAttribute("disabled")) return;
    const heading = areaRef.current?.querySelector<HTMLElement>("h2, h3");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [step, busy]);
  return { areaRef, wentBack: () => void (from.current = step) };
}
