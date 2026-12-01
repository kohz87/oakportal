"use client";

import { useActionState, useState } from "react";
import { Button, Dialog, Field, TextArea } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { terminateAgreementAction } from "../actions/terminate-agreement-action";

export interface TerminateAgreementFormProps {
  agreementId: string;
  /** A draft is only cancelled; an effective agreement also ends its live services. */
  effective: boolean;
  /** The services that end with an effective agreement. */
  liveServiceNames: readonly string[];
}

// Terminating asks for a reason in a dialog and says what it does: which services end and that their future billing stops.
export function TerminateAgreementForm({ agreementId, effective, liveServiceNames }: TerminateAgreementFormProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(terminateAgreementAction, null);
  return (
    <>
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Terminate agreement
        </Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} label="Terminate agreement">
        <h2>Terminate agreement</h2>
        {effective ? (
          <>
            <p>
              {liveServiceNames.length === 0
                ? "This agreement has no live services. Terminating cancels it."
                : liveServiceNames.length === 1
                  ? "Terminating ends this live service today and stops its future billing:"
                  : "Terminating ends these " + liveServiceNames.length + " live services today and stops their future billing:"}
            </p>
            {liveServiceNames.length > 0 ? (
              <ul>
                {liveServiceNames.map((name, index) => (
                  <li key={index + name}>{name}</li>
                ))}
              </ul>
            ) : null}
            <p className="foot-note">
              Open deadlines for these services that fall due after today are cancelled. The agreement is then cancelled, and ended services
              are not reopened.
            </p>
          </>
        ) : (
          <p>This cancels the draft agreement. No services have started, so nothing is ended or billed.</p>
        )}
        <form action={formAction} className="money-form-sm">
          <input type="hidden" name="agreementId" value={agreementId} />
          <Field label="Reason for terminating (kept in the audit log)">
            <TextArea name="reason" rows={3} required />
          </Field>
          <FormError state={state} />
          <div className="acts end">
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Terminating…" : "Terminate agreement"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
