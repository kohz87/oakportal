"use client";

import { useActionState } from "react";
import { useSavedToast } from "../../_shared/use-saved-toast";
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
  // No ref, and data-no-discard: the drawer keeps one "typed" memory for all its forms, so this one neither sets nor clears it.
  useSavedToast(state, "Owner saved");
  return (
    <form action={formAction} className="work-form" data-no-discard="">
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
