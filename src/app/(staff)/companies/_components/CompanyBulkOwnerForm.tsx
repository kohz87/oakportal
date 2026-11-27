"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, SelectInput, useToast, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { bulkDoneText } from "../_lib/bulk-done-text";
import { bulkAssignOwnerAction } from "../actions/bulk-assign-owner-action";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";

export interface CompanyBulkOwnerFormProps {
  ids: string[];
  /** Unassigned (empty value) plus every workspace member. */
  ownerOptions: readonly SelectOption[];
  onDone: () => void;
}

const CHOOSE = "-";

// Bulk bar: set the owner of every ticked company. Nothing happens until a person is chosen.
export function CompanyBulkOwnerForm({ ids, ownerOptions, onDone }: CompanyBulkOwnerFormProps) {
  const [state, formAction, pending] = useActionState<ActionState<BulkCompanyResult>, FormData>(bulkAssignOwnerAction, null);
  const [owner, setOwner] = useState(CHOOSE);
  const { toast } = useToast();
  useEffect(() => {
    if (state?.ok) {
      toast(bulkDoneText("Updated owner of", state));
      onDone();
    }
  }, [state, toast, onDone]);
  return (
    <form action={formAction} className="acts">
      {ids.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <SelectInput
        name="owner"
        aria-label="Owner for the selected companies"
        options={[{ value: CHOOSE, label: "Set owner…", disabled: true }, ...ownerOptions]}
        value={owner}
        onChange={(event) => setOwner(event.target.value)}
      />
      <Button type="submit" disabled={pending || owner === CHOOSE}>
        Set owner
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
