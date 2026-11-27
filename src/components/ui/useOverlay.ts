"use client";

import { useEffect, useRef, type RefObject } from "react";
import { registerOverlay } from "./register-overlay";
import { useFocusTrap } from "./useFocusTrap";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Shared by Drawer and Dialog: Escape closes, Tab stays inside the panel (the rest of the app is inert),
// focus moves into the panel on open and returns to the opener on close.
export function useOverlay(open: boolean, panelRef: RefObject<HTMLElement | null>, onClose: () => void): void {
  const closeRef = useRef(onClose);
  // Declared first so its cleanup (removing inert) runs before the focus restore below.
  useFocusTrap(panelRef, open);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus();
    // With dialogs open inside dialogs, Escape closes only the top one.
    const entry = registerOverlay();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && entry.isTop()) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      entry.release();
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, panelRef]);
}
