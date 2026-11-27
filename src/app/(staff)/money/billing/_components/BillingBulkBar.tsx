"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { markOccurrencesBilledAction } from "../actions/mark-occurrences-billed-action";

export interface BillingBulkBarProps {
  ids: string[];
  defaultBilledDate: string;
  onDone: () => void;
  onCancel: () => void;
}

// The form inside the "Mark as billed" dialog: a billed date and an invoice reference for the ticked occurrences.
export function BillingBulkBar({ ids, defaultBilledDate, onDone, onCancel }: BillingBulkBarProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(markOccurrencesBilledAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="money-form">
      {ids.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <Field label="Billed date">
        <TextInput type="date" name="billedDate" required defaultValue={defaultBilledDate} />
      </Field>
      <Field label="Invoice reference">
        <TextInput name="externalReference" maxLength={200} placeholder="For example: INV-0412" />
      </Field>
      <FieldMessages messages={[...(errors.billedDate ?? []), ...(errors.ids ?? [])]} />
      {state && !state.ok && !Object.keys(errors).length ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending || ids.length === 0}>
          {"Mark " + ids.length + " as billed"}
        </Button>
      </div>
    </form>
  );
}
