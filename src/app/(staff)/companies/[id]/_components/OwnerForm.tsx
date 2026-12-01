"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { assignCompanyOwnerAction } from "../actions/assign-company-owner-action";
import { FormError } from "../../../_shared/FormError";

export interface OwnerFormProps {
  companyId: string;
  ownerUserId: string | null;
  /** Unassigned plus every workspace member; the value is the user id, or empty for unassigned. */
  ownerOptions: readonly SelectOption[];
  onDone: () => void;
}

// Owner picker: any member of the workspace, or unassigned. Closes the dialog once saved.
export function OwnerForm({ companyId, ownerUserId, ownerOptions, onDone }: OwnerFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(assignCompanyOwnerAction, null);
  useSavedToast(state, "Owner changed");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Owner">
        <SelectInput name="owner" options={ownerOptions} defaultValue={ownerUserId ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Save owner
        </Button>
      </div>
    </form>
  );
}
