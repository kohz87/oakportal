"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui";
import type { PagingState } from "../_lib/build-form-page-view";

export interface PublicFormActionsProps {
  /** Keys the "a submit was started" flag, so another form in the same tab is not reloaded. */
  formKey?: string;
  submitUrl: string;
  saveUrl: string;
  /** Where Continue, Review answers and Back post to (a paged form). */
  stepUrl?: string;
  canSave: boolean;
  /** The form's own wording for Submit when the form has no paging. */
  submitLabel?: string;
  /** Set on a paged form (or one with a review step): the primary action, Back and the page position. */
  paging?: PagingState | null;
}

// The main action comes first in the markup so Enter does it, then save, then Back; from 481px the row reverses, so Back
// is on the left and the main action rightmost. A single page form has Submit; a paged form has Continue (Review answers
// on the last page when the form has a review step, Submit otherwise) and Back; the review step has Submit and Back.
// Once a button is pressed all are switched off until the page is left, so a double tap cannot post twice. (The server also
// answers a repeated post with the first response, via the form's one-time token.) With a stop block showing, the main
// action is not offered at all.
export function PublicFormActions({ submitUrl, saveUrl, stepUrl, canSave, submitLabel, formKey = "form", paging = null }: PublicFormActionsProps) {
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
  const review = paging?.mode === "review";
  const primary = paging?.primary ?? "submit";
  const advance = primary === "submit" ? { url: submitUrl, label: paging?.primaryLabel ?? submitLabel ?? "Submit", icon: "send" as const } : { url: stepUrl ?? submitUrl, label: paging?.primaryLabel ?? "Continue", icon: primary === "review" ? ("eye" as const) : undefined };
  return (
    <div className="acts pub-acts" ref={anchor}>
      {paging?.stopped ? null : (
        <Button type="submit" variant="primary" formAction={advance.url} icon={advance.icon} disabled={pending} data-advance="" onClick={(event) => lock(event, true)}>
          {pending && primary === "submit" ? "Sending..." : advance.label}
        </Button>
      )}
      {canSave && !review ? (
        <Button type="submit" formAction={saveUrl} formNoValidate disabled={pending} onClick={(event) => lock(event, false)}>
          Save and continue later
        </Button>
      ) : null}
      {paging?.hasBack && !review ? (
        <Button type="submit" formAction={stepUrl} formNoValidate name="go" value="back" disabled={pending} onClick={(event) => lock(event, false)}>
          Back
        </Button>
      ) : null}
      {paging?.hasBack && review && paging.backHref ? (
        <a className="btn" href={paging.backHref}>
          Back
        </a>
      ) : null}
    </div>
  );
}
