"use client";

import { useEffect, type RefObject } from "react";
import { syncErrorSummary } from "./error-summary";
import { visibleAlerts } from "./visible-alerts";

// Dialogs and drawers scroll, and their button row sticks to the bottom. An error that appears above that row can sit
// below the fold, so this brings the first message into view. It does so once on open and then only when the first
// message is a new one (different node or text), or when a submit just finished and a message is showing, so an old
// error is not scrolled back to on every unrelated change. The scroll margin on [role="alert"] in overlays.css keeps it
// clear of the sticky row.
export function useErrorIntoView(open: boolean, panelRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    let seenNode: HTMLElement | undefined;
    let seenText = "";
    let submitted = false;
    let disarm = 0;
    const check = () => {
      syncErrorSummary(panel);
      const message = visibleAlerts(panel)[0];
      if (!message) {
        seenNode = undefined;
        seenText = "";
        return;
      }
      const text = (message.textContent ?? "").trim();
      const changed = message !== seenNode || text !== seenText;
      seenNode = message;
      seenText = text;
      if (!changed && !submitted) return;
      submitted = false;
      message.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    check();
    // check syncs the summary line, which is a DOM change itself; the second pass changes nothing, so it settles.
    const observer = new MutationObserver(check);
    observer.observe(panel, { childList: true, subtree: true, characterData: true });
    // A repeated error is the same node with the same text; after a submit the next change that leaves a message
    // showing counts as new, so it is brought into view again.
    const onSubmit = () => {
      submitted = true;
      window.clearTimeout(disarm);
      disarm = window.setTimeout(() => {
        submitted = false;
      }, 15000);
    };
    panel.addEventListener("submit", onSubmit);
    return () => {
      observer.disconnect();
      panel.removeEventListener("submit", onSubmit);
      window.clearTimeout(disarm);
    };
  }, [open, panelRef]);
}
