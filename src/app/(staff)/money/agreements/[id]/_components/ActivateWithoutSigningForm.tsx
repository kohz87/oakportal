"use client";

import { useEffect, useState } from "react";
import { Button, ConfirmDialog, Field, TextArea } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { activateAgreementAction } from "../actions/activate-agreement-action";

// Activating a draft whose letter was never signed asks for a reason in a dialog first. The reason and the person are kept in the audit log.
// A refused attempt keeps the reason that was typed. signed: the letter from Generate documents that was signed for the agreement, which did not activate it (signedLetterText).
export function ActivateWithoutSigningForm({ agreementId, signed = null }: { agreementId: string; signed?: string | null }) {
  const [open, setOpen] = useState(false);
  const { state, pending, blocked, formProps } = useKeptForm<ActionState<{ count: number }>>(activateAgreementAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);
  return (
    <>
      <div>
        <Button icon="check" onClick={() => setOpen(true)}>
          Activate without signing…
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        title="Activate without signing"
        confirmLabel={pending ? "Activating…" : "Activate without signing"}
        pending={pending}
        confirmDisabled={blocked}
        onConfirm={() => formProps.ref.current?.requestSubmit()}
        onCancel={() => setOpen(false)}
      >
        <p>
          {signed ?? "This version of the letter has not been signed."} Activating now starts the services with their fee lines and deadlines, and their fees start billing. A
          service the company already has keeps its own fees instead of those in the letter; change them on the company&apos;s Billing tab. A letter that has been generated is finalised, and filed to SharePoint when filing is on.
        </p>
        <form {...formProps} className="money-form-sm">
          <FormSummary state={state} shownKeys={["reason"]} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <Field label={(signed ? "Reason for activating by hand" : "Reason for activating without signing") + " (kept with your name in the audit log)"}>
            <TextArea name="reason" rows={3} maxLength={1000} aria-invalid={errors.reason ? true : undefined} />
            <FieldMessages name="reason" messages={errors.reason} />
          </Field>
        </form>
      </ConfirmDialog>
    </>
  );
}
