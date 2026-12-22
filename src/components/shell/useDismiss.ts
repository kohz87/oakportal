"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type RefObject } from "react";
import { registerOverlay } from "@/components/ui/register-overlay";
import { focusLeft } from "./focus-left";
import { pressedOutside } from "./pressed-outside";

/** Closes an open popover on an outside click, when focus moves outside it, on Escape, and whenever the route changes. */
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void): void {
  const pathname = usePathname();
  const closeRef = useRef(close);

  useEffect(() => {
    closeRef.current = close;
  }, [close]);

  useEffect(() => {
    closeRef.current();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    // While open, the popover is the top layer, so that Escape leaves a dialog or panel around it open.
    const entry = registerOverlay();
    const onDown = (event: MouseEvent) => {
      if (pressedOutside(ref.current, event.target as Node)) closeRef.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    // focusin, not blur: it fires once focus has landed, so nothing is closed under a move still in progress.
    const onFocus = (event: FocusEvent) => {
      if (focusLeft(ref.current, event.target as Element)) closeRef.current();
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      entry.release();
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref]);
}
