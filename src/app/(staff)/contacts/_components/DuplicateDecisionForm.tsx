"use client";

import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useActionState, useEffect, useRef } from "react";
import { TextInput } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { recordDuplicateDecisionAction } from "../actions/record-duplicate-decision-action";

// Records "Not the same person". The reason is required by the service.
export function DuplicateDecisionForm({ contactId, candidateId }: { contactId: string; candidateId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(recordDuplicateDecisionAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const message = formSummaryText(state, []) || null;
  return (
    <form ref={formRef} action={formAction} className="contact-inline" noValidate>
      <input type="hidden" name="contactId" value={contactId} />
      <input type="hidden" name="candidateId" value={candidateId} />
      <TextInput name="reason" aria-label="Reason" placeholder="Why they are different" required maxLength={500} />
      <button type="submit" className="btn sm g" disabled={pending}>
        Not the same person
      </button>
      {message ? <p className="form-error" role="alert">{message}</p> : null}
    </form>
  );
}
