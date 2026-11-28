"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui";

export interface PublicFormActionsProps {
  /** Keys the "a submit was started" flag, so another form in the same tab is not reloaded. */
  formKey?: string;
  submitUrl: string;
  saveUrl: string;
  canSave: boolean;
}

// Submit comes first in the markup so Enter submits; saving keeps the answers for later.
// Once a button is pressed both are switched off until the page is left, so a double tap cannot post twice.
// (The server also answers a repeated post with the first response, via the form's one-time token.)
export function PublicFormActions({ submitUrl, saveUrl, canSave, formKey = "form" }: PublicFormActionsProps) {
  const [pending, setPending] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  // Coming back with the browser's back button restores the page from memory, with the old one-time token:
  // load it afresh so an edited resubmit is a new post. Only when a submit was started from this form (any submit,
  // Enter key included, is noted on the form's submit event); a page restored without one keeps what was typed.
  useEffect(() => {
    const key = "pubform-submitted:" + formKey;
    const form = anchor.current?.closest("form");
    const mark = () => sessionStorage.setItem(key, "1");
    form?.addEventListener("submit", mark);
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted && sessionStorage.getItem(key) === "1") {
        sessionStorage.removeItem(key);
        window.location.reload();
      }
    };
    window.addEventListener("pageshow", reset);
    return () => {
      form?.removeEventListener("submit", mark);
      window.removeEventListener("pageshow", reset);
    };
  }, [formKey]);
  // Switched off after the click has started the post, not during it (a disabled button would drop its formaction).
  // Submit locks only when the browser's checks pass (a missing required answer blocks the post, so nothing is sent).
  const lock = (event: MouseEvent<HTMLButtonElement>, validate: boolean) => {
    if (validate && event.currentTarget.form?.checkValidity() === false) return;
    setTimeout(() => setPending(true), 0);
  };
  return (
    <div className="acts pub-acts" ref={anchor}>
      <Button type="submit" variant="primary" formAction={submitUrl} icon="send" disabled={pending} onClick={(event) => lock(event, true)}>
        {pending ? "Sending..." : "Submit"}
      </Button>
      {canSave ? (
        <Button type="submit" formAction={saveUrl} formNoValidate disabled={pending} onClick={(event) => lock(event, false)}>
          Save and continue later
        </Button>
      ) : null}
    </div>
  );
}
