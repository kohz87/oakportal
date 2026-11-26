"use client";

import { useActionState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { waiveDeadlineAction } from "../actions/waive-deadline-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function WaiveDeadlineForm({ deadlineId }: { deadlineId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(waiveDeadlineAction, null);
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Reason">
        <TextArea name="reason" rows={3} required minLength={3} maxLength={500} placeholder="For example the client confirmed the entity is dormant" />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>Waive deadline</Button>
      </div>
    </form>
  );
}
