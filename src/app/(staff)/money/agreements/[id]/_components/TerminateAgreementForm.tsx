"use client";

import { useEffect, useState } from "react";
import { Button, ConfirmDialog, Field, TextArea } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { terminateAgreementAction } from "../actions/terminate-agreement-action";

export interface TerminateAgreementFormProps {
  agreementId: string;
  /** A draft is only cancelled; an effective agreement also ends its live services. */
  effective: boolean;
  /** The services that end with an effective agreement. */
  liveServiceNames: readonly string[];
}

// Terminating (or cancelling a draft) asks for a reason in a dialog and says what it does: which services end today, and what happens to their charges.
// A refused attempt keeps the reason that was typed.
export function TerminateAgreementForm({ agreementId, effective, liveServiceNames }: TerminateAgreementFormProps) {
  const [open, setOpen] = useState(false);
  const { state, pending, blocked, formProps } = useKeptForm<ActionState>(terminateAgreementAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  const actionLabel = effective ? "Terminate agreement" : "Cancel draft";
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);
  return (
    <>
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          {actionLabel}
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        title={actionLabel}
        confirmLabel={pending ? (effective ? "Terminating…" : "Cancelling…") : actionLabel}
        cancelLabel={effective ? "Cancel" : "Keep draft"}
        danger
        pending={pending}
        confirmDisabled={blocked}
        onConfirm={() => formProps.ref.current?.requestSubmit()}
        onCancel={() => setOpen(false)}
      >
        {effective ? (
          <>
            <p>
              {liveServiceNames.length === 0
                ? "This agreement has no live services. Terminating cancels it."
                : liveServiceNames.length === 1
                  ? "Terminating ends this live service today:"
                  : "Terminating ends these " + liveServiceNames.length + " live services today:"}
            </p>
            {liveServiceNames.length > 0 ? (
              <ul>
                {liveServiceNames.map((name, index) => (
                  <li key={index + name}>{name}</li>
                ))}
              </ul>
            ) : null}
            <p className="foot-note">
              Future charges are cancelled at the next billing check. Charges with a changed date or amount stay open for you to review. Open
              deadlines for these services that fall due after today are cancelled. The agreement is then cancelled, and ended services are not
              reopened.
            </p>
          </>
        ) : (
          <p>This cancels the draft agreement. No services have started, so nothing is ended or billed.</p>
        )}
        <form {...formProps} className="money-form-sm">
          <FormSummary state={state} shownKeys={["reason"]} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <Field label={effective ? "Reason for terminating (kept in the audit log)" : "Reason for cancelling (kept in the audit log)"}>
            <TextArea name="reason" rows={3} aria-invalid={errors.reason ? true : undefined} />
            <FieldMessages name="reason" messages={errors.reason} />
          </Field>
        </form>
      </ConfirmDialog>
    </>
  );
}
