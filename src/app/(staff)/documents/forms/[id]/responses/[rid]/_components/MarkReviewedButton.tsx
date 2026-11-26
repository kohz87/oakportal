"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { markSubmissionReviewedAction } from "../actions/mark-submission-reviewed-action";
import type { FormActionState } from "../../../../_lib/form-action-state";

export interface MarkReviewedButtonProps {
  formId: string;
  submissionId: string;
  reviewed: boolean;
}

// Stamps the response reviewed for the signed-in person. Once reviewed the button is spent.
export function MarkReviewedButton({ formId, submissionId, reviewed }: MarkReviewedButtonProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(markSubmissionReviewedAction, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="submissionId" value={submissionId} />
      <input type="hidden" name="reviewed" value="1" />
      <Button type="submit" disabled={reviewed || pending}>{reviewed ? "Reviewed" : "Mark reviewed"}</Button>
      {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
