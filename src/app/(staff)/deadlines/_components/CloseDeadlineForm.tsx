"use client";

import { useActionState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { closeDeadlineAction } from "../actions/close-deadline-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function CloseDeadlineForm({ deadlineId }: { deadlineId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(closeDeadlineAction, null);
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Proof note">
        <TextArea name="proofNote" rows={3} maxLength={2000} placeholder="For example the BizFile receipt number" />
      </Field>
      <Field label="Or upload the proof">
        <input className="input" type="file" name="proof" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.docx,.xlsx,.eml" />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>Close with proof</Button>
      </div>
    </form>
  );
}
