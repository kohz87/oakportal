"use client";

import { useActionState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { terminateAgreementAction } from "../actions/terminate-agreement-action";

export function TerminateAgreementForm({ agreementId }: { agreementId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(terminateAgreementAction, null);
  return (
    <form action={formAction} className="money-form-sm">
      <input type="hidden" name="agreementId" value={agreementId} />
      <Field label="Reason for terminating (kept in the audit log)">
        <TextArea name="reason" rows={2} required />
      </Field>
      <div>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Terminating…" : "Terminate agreement"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
