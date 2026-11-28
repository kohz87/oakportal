"use client";

import { useEffect, type RefObject } from "react";
import { visibleFocusables } from "./visible-focusables";

// A menu opened from a button: focus moves to its first item on open (no ring when the button was clicked), and goes back to the
// button on close if it was still inside the menu (Escape, or an item that closed it), so the keyboard never loses its place.
export function useMenuFocus(open: boolean, popRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const pop = popRef.current;
    if (!open || !pop) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const quiet = opener !== null && !opener.matches(":focus-visible");
    visibleFocusables(pop)[0]?.focus(quiet ? ({ focusVisible: false } as FocusOptions) : undefined);
    return () => {
      const active = document.activeElement;
      if (opener?.isConnected && (active === document.body || (active instanceof Node && pop.contains(active)))) opener.focus();
    };
  }, [open, popRef]);
}
