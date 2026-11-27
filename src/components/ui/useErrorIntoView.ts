"use client";

import { useEffect, type RefObject } from "react";
import { visibleAlerts } from "./visible-alerts";

// Dialogs and drawers scroll, and their button row sticks to the bottom. An error that appears above that row can sit
// below the fold, so this brings the first message into view. It does so once on open and then only when the first
// message is a new one (different node or text), or when a submit just settled and a message is showing (the same message
// again counts), so an old error is not scrolled back to on every unrelated change. A submit has settled when its button
// is enabled again; a form whose button never disables is treated as settled after a short wait. Only messages inside this
// panel count. The scroll margin on [role="alert"] in overlays.css keeps the message clear of the sticky row.
export function useErrorIntoView(open: boolean, panelRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    let seenNode: HTMLElement | undefined;
    let seenText = "";
    let submitted = false;
    let pendingSeen = false;
    let fallback = 0;
    const pending = () => panel.querySelector('[type="submit"]:disabled') !== null;
    const reveal = (message: HTMLElement) => message.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const settle = () => {
      submitted = false;
      pendingSeen = false;
      window.clearTimeout(fallback);
    };
    const check = () => {
      const message = visibleAlerts(panel)[0];
      if (submitted && pending()) pendingSeen = true;
      const settled = submitted && !pending() && pendingSeen;
      if (!message) {
        seenNode = undefined;
        seenText = "";
        if (settled) settle();
        return;
      }
      const text = (message.textContent ?? "").trim();
      const changed = message !== seenNode || text !== seenText;
      seenNode = message;
      seenText = text;
      if (settled) {
        settle();
        reveal(message);
      } else if (changed && !submitted) {
        reveal(message);
      }
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(panel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "aria-busy"] });
    const onSubmit = () => {
      submitted = true;
      pendingSeen = false;
      window.clearTimeout(fallback);
      fallback = window.setTimeout(() => {
        if (!submitted) return;
        settle();
        const message = visibleAlerts(panel)[0];
        if (message) reveal(message);
      }, 2500);
    };
    panel.addEventListener("submit", onSubmit);
    return () => {
      observer.disconnect();
      panel.removeEventListener("submit", onSubmit);
      window.clearTimeout(fallback);
    };
  }, [open, panelRef]);
}
