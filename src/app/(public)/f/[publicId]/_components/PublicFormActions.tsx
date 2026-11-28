"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui";

export interface PublicFormActionsProps {
  submitUrl: string;
  saveUrl: string;
  canSave: boolean;
}

// Submit comes first in the markup so Enter submits; saving keeps the answers for later.
// Once a button is pressed both are switched off until the page is left, so a double tap cannot post twice.
// (The server also answers a repeated post with the first response, via the form's one-time token.)
export function PublicFormActions({ submitUrl, saveUrl, canSave }: PublicFormActionsProps) {
  const [pending, setPending] = useState(false);
  // Coming back with the browser's back button restores the page from memory, with the old one-time token:
  // load it afresh so an edited resubmit is a new post.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  // Switched off after the click has started the post, not during it (a disabled button would drop its formaction).
  // Submit locks only when the browser's checks pass (a missing required answer blocks the post, so nothing is sent).
  const lock = (event: MouseEvent<HTMLButtonElement>, validate: boolean) => {
    if (validate && event.currentTarget.form?.checkValidity() === false) return;
    setTimeout(() => setPending(true), 0);
  };
  return (
    <div className="acts pub-acts">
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
