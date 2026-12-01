"use client";

import { useEffect, useRef, type RefObject } from "react";
import { lockPageScroll } from "./lock-page-scroll";
import { registerOverlay } from "./register-overlay";
import { useErrorIntoView } from "./useErrorIntoView";
import { useFocusTrap } from "./useFocusTrap";
import { visibleFocusables } from "./visible-focusables";

// Shared by Drawer and Dialog: Escape closes, Tab stays inside the panel (the rest of the app is inert),
// focus moves into the panel on open and returns to the opener on close.
export function useOverlay(open: boolean, panelRef: RefObject<HTMLElement | null>, onClose: () => void): void {
  const closeRef = useRef(onClose);
  // Declared first so its cleanup (removing inert) runs before the focus restore below.
  useFocusTrap(panelRef, open);
  useErrorIntoView(open, panelRef);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    // Focus goes to the first field. When the opener was clicked (no keyboard focus ring on it), the field takes no ring either.
    const quiet = previous !== null && !previous.matches(":focus-visible");
    const firstField = panel ? visibleFocusables(panel).find((el) => !el.hasAttribute("data-overlay-close")) : undefined;
    (firstField ?? panel)?.focus(quiet ? ({ focusVisible: false } as FocusOptions) : undefined);
    // With dialogs open inside dialogs, Escape closes only the top one.
    const entry = registerOverlay();
    const unlockPage = lockPageScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && entry.isTop()) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      entry.release();
      unlockPage();
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, panelRef]);
}
