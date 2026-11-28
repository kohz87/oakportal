"use client";

import { useEffect, type RefObject } from "react";
import { visibleAlerts } from "./visible-alerts";

// Dialogs and drawers scroll, and their button row sticks to the bottom. An error that appears above that row can sit
// below the fold, so this brings the first message into view. It does so once on open, whenever the first message's node
// or text changes (a new error shows at once, even on a form whose button never disables), and when a submit has just
// settled and a message is showing (the same message again counts). A submit has settled when the button that was
// pressed (event.submitter) is enabled again; while it is still disabled the request is in flight, nothing is
// revealed (an old message is not scrolled to mid-request) and the wait is re-armed. A form whose button never disables
// has no in-flight state, so only a repeat of the same message waits for the short timer. Only messages inside this
// panel count. The scroll margin on [role="alert"] in overlays.css keeps the message clear of the sticky row.
export function useErrorIntoView(open: boolean, panelRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    let seenNode: HTMLElement | undefined;
    let seenText = "";
    let submitted = false;
    let pendingSeen = false;
    let submitter: HTMLElement | null = null;
    let submitForm: HTMLFormElement | null = null;
    let fallback = 0;
    // Only the form that was submitted counts: another form's disabled button in the same panel is not this request.
    const pending = () => {
      if (submitter?.isConnected) return (submitter as HTMLButtonElement).disabled;
      return submitForm?.isConnected ? submitForm.querySelector('[type="submit"]:disabled') !== null : false;
    };
    const reveal = (message: HTMLElement) => message.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const settle = () => {
      submitted = false;
      pendingSeen = false;
      window.clearTimeout(fallback);
    };
    const check = () => {
      const message = visibleAlerts(panel)[0];
      const inFlight = submitted && pending();
      if (inFlight) pendingSeen = true;
      const settled = submitted && !inFlight && pendingSeen;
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
      } else if (changed && !inFlight) {
        if (submitted) settle();
        reveal(message);
      }
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(panel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled"] });
    const arm = () => {
      window.clearTimeout(fallback);
      fallback = window.setTimeout(() => {
        if (!submitted) return;
        if (pending()) {
          arm();
          return;
        }
        settle();
        const message = visibleAlerts(panel)[0];
        if (message) reveal(message);
      }, 2500);
    };
    const onSubmit = (event: Event) => {
      submitter = (event as SubmitEvent).submitter;
      submitForm = event.target instanceof HTMLFormElement ? event.target : null;
      submitted = true;
      pendingSeen = false;
      arm();
    };
    panel.addEventListener("submit", onSubmit);
    return () => {
      observer.disconnect();
      panel.removeEventListener("submit", onSubmit);
      window.clearTimeout(fallback);
    };
  }, [open, panelRef]);
}
