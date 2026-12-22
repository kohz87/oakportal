"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { PagingState } from "../_lib/build-form-page-view";
import { markMissingFields } from "./mark-missing-fields";
import { missingCountText } from "./missing-count-text";
import type { PubForm } from "./pub-row-types";
import { unmarkChangedRow } from "./unmark-changed-row";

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
// With script, the browser's own check (one bubble, one question at a time) is switched off for this form: Continue, Review and Submit
// check every shown question at once, mark each wrong one with its own message, say how many, and move to the first. Save and Back
// (and the upload and entry buttons) are never held, as before. Without script the browser's check stays, and the server checks last.
export function PublicFormActions({ submitUrl, saveUrl, stepUrl, canSave, submitLabel, formKey = "form", paging = null }: PublicFormActionsProps) {
  const [pending, setPending] = useState(false);
  const [missing, setMissing] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);
  // Coming back with the browser's back button restores the page from memory, with the old one-time token:
  // load it afresh so an edited resubmit is a new post. Only when a submit was started from this form (any submit,
  // Enter key included, is noted on the form's submit event); a page restored without one keeps what was typed.
  useEffect(() => {
    const key = "pubform-submitted:" + formKey;
    const form = anchor.current?.closest("form");
    if (form) form.noValidate = true;
    // Any post that is not held is noted on the form's submit event (Enter key included), and a main action locks the buttons.
    const onSubmit = (event: Event) => {
      const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
      if (form && !submitter?.formNoValidate) {
        const { count, first } = markMissingFields(form as unknown as PubForm);
        setMissing(count);
        if (count > 0) {
          event.preventDefault();
          first?.focus?.();
          return;
        }
        // Switched off after the click has started the post, not during it (a disabled button would drop its formaction).
        setTimeout(() => setPending(true), 0);
      }
      sessionStorage.setItem(key, "1");
    };
    // The person changed a question that was marked: its mark goes at once.
    const onChange = (event: Event) => {
      if (form) setMissing(unmarkChangedRow(form as unknown as PubForm, event.target as Element | null));
    };
    form?.addEventListener("submit", onSubmit);
    form?.addEventListener("input", onChange);
    form?.addEventListener("change", onChange);
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted && sessionStorage.getItem(key) === "1") {
        sessionStorage.removeItem(key);
        window.location.reload();
      }
    };
    window.addEventListener("pageshow", reset);
    return () => {
      if (form) form.noValidate = false;
      form?.removeEventListener("submit", onSubmit);
      form?.removeEventListener("input", onChange);
      form?.removeEventListener("change", onChange);
      window.removeEventListener("pageshow", reset);
    };
  }, [formKey]);
  // Save and Back are switched off after the click has started the post, not during it, and are never held by a check.
  const lock = () => {
    setTimeout(() => setPending(true), 0);
  };
  const review = paging?.mode === "review";
  const primary = paging?.primary ?? "submit";
  const advance = primary === "submit" ? { url: submitUrl, label: paging?.primaryLabel ?? submitLabel ?? "Submit", icon: "send" as const } : { url: stepUrl ?? submitUrl, label: paging?.primaryLabel ?? "Continue", icon: primary === "review" ? ("eye" as const) : undefined };
  return (
    <>
      {missing > 0 ? (
        <p role="alert" className="foot-note pub-missing pub-missing-summary">
          {missingCountText(missing)}
        </p>
      ) : null}
      <div className="acts pub-acts" ref={anchor}>
        {paging?.stopped ? null : (
          <Button type="submit" variant="primary" formAction={advance.url} icon={advance.icon} disabled={pending} data-advance="">
            {pending && primary === "submit" ? "Sending..." : advance.label}
          </Button>
        )}
        {canSave && !review ? (
          <Button type="submit" formAction={saveUrl} formNoValidate disabled={pending} onClick={lock}>
            Save and continue later
          </Button>
        ) : null}
        {paging?.hasBack && !review ? (
          <Button type="submit" formAction={stepUrl} formNoValidate name="go" value="back" disabled={pending} onClick={lock}>
            Back
          </Button>
        ) : null}
        {paging?.hasBack && review && paging.backHref ? (
          <a className="btn" href={paging.backHref}>
            Back
          </a>
        ) : null}
      </div>
    </>
  );
}
