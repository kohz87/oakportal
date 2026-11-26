"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, type SelectOption } from "@/components/ui";
import { assignDeadlineOwnerAction } from "../actions/assign-deadline-owner-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export interface DeadlineOwnerFormProps {
  deadlineId: string;
  ownerUserId: string | null;
  options: SelectOption[];
}

export function DeadlineOwnerForm({ deadlineId, ownerUserId, options }: DeadlineOwnerFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(assignDeadlineOwnerAction, null);
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Owner">
        <SelectInput name="owner" options={options} defaultValue={ownerUserId ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>Save owner</Button>
      </div>
    </form>
  );
}
