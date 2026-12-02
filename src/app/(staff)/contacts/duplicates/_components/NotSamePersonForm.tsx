"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { recordDuplicateDecisionAction } from "../../actions/record-duplicate-decision-action";

export interface NotSamePersonFormProps {
  contactId: string;
  candidateId: string;
}

// Records "Not the same person" for a pair. The reason is required. On success the list is refreshed,
// so the pair leaves the page unless one of the records changes later.
export function NotSamePersonForm({ contactId, candidateId }: NotSamePersonFormProps) {
  const router = useRouter();
  const { state, blocked, formProps } = useKeptForm<ActionState>(recordDuplicateDecisionAction, null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const message = formSummaryText(state, []) || null;
  return (
    <form {...formProps} className="contact-inline">
      <input type="hidden" name="contactId" value={contactId} />
      <input type="hidden" name="candidateId" value={candidateId} />
      <TextInput name="reason" aria-label="Reason" placeholder="Why they are different" required maxLength={500} />
      <button type="submit" className="btn sm g" disabled={blocked}>
        Not the same person
      </button>
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
    </form>
  );
}
