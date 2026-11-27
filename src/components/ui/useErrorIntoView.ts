"use client";

import { useEffect, type RefObject } from "react";

// Dialogs and drawers scroll, and their button row sticks to the bottom. An error that appears (or is repeated by
// another submit) above that row can sit below the fold, so this brings the first message into view.
// The scroll margin on [role="alert"] in overlays.css keeps it clear of the sticky row.
export function useErrorIntoView(open: boolean, panelRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const reveal = () => {
      const alerts = Array.from(panel.querySelectorAll<HTMLElement>('[role="alert"]'));
      const message = alerts.find((el) => (el.textContent ?? "").trim() !== "");
      message?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const observer = new MutationObserver(reveal);
    observer.observe(panel, { childList: true, subtree: true, characterData: true });
    const timers: number[] = [];
    // A repeated error changes nothing in the page, so a submit also looks again once the answer is back.
    const onSubmit = () => {
      timers.push(window.setTimeout(reveal, 400), window.setTimeout(reveal, 1200));
    };
    panel.addEventListener("submit", onSubmit);
    return () => {
      observer.disconnect();
      panel.removeEventListener("submit", onSubmit);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [open, panelRef]);
}
