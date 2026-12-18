"use client";

import { useEffect, type RefObject } from "react";
import { holdInert } from "./hold-inert";
import { hasNewerModal } from "./has-newer-modal";
import { insideOpenCalendar } from "./inside-open-calendar";
import { trapTargets } from "./trap-targets";
import { visibleFocusables } from "./visible-focusables";

// Keeps Tab and Shift+Tab inside ref while active. Makes the app-root siblings inert (counted, see holdInert) and restores them after.
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const container = ref.current;
    if (!active || !container) return;

    // Never make inert an element that contains the trapped panel (for example a wrapper around it).
    const releaseInert = holdInert(trapTargets(document, container));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      // A date calendar opened from a field here is drawn outside this panel; Tab moves through it (it closes itself on leaving).
      if (insideOpenCalendar(document.activeElement)) return;
      // A newer dialog or panel opened on top owns Tab; this one stays out of its way.
      if (hasNewerModal(container)) return;
      const focusables = visibleFocusables(container);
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
      releaseInert();
    };
  }, [ref, active]);
}
