"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// The app-root siblings that are made inert while a trapped panel is open.
const ROOT_SIBLINGS = "#main, main, [data-app-root-sibling], nav.side, header.top";

// Keeps Tab and Shift+Tab inside ref while active. Makes the app-root siblings inert and restores them after.
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const container = ref.current;
    if (!active || !container) return;

    // Never make inert an element that contains the trapped panel (for example a wrapper around it).
    const siblings = Array.from(document.querySelectorAll<HTMLElement>(ROOT_SIBLINGS)).filter(
      (el) => !el.contains(container),
    );
    const saved = siblings.map((el) => [el, el.getAttribute("inert")] as const);
    for (const el of siblings) el.setAttribute("inert", "");

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement;
      const inside = current !== null && container.contains(current);
      if (event.shiftKey) {
        if (!inside || current === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      for (const [el, value] of saved) {
        if (value === null) el.removeAttribute("inert");
        else el.setAttribute("inert", value);
      }
    };
  }, [ref, active]);
}
