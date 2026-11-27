"use client";

import { useActionState, useState } from "react";
import { Button, Dialog, Field, TextArea } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { terminateAgreementAction } from "../actions/terminate-agreement-action";

// Terminating asks for a reason in a dialog, so the card shows one button instead of an open form.
export function TerminateAgreementForm({ agreementId }: { agreementId: string }) {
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
