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
}

// Marks the selected open occurrences billed, with a billed date and an invoice reference.
export function BillingBulkBar({ ids, defaultBilledDate, onDone }: BillingBulkBarProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(markOccurrencesBilledAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="billing-bulk">
      {ids.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <Field label="Billed date">
        <TextInput type="date" name="billedDate" required defaultValue={defaultBilledDate} />
      </Field>
      <Field label="Invoice reference">
        <TextInput name="externalReference" maxLength={200} placeholder="For example: INV-0412" />
      </Field>
      <Button type="submit" variant="primary" icon="receipt" disabled={pending || ids.length === 0}>
        {"Mark " + ids.length + " as billed"}
      </Button>
      <FieldMessages messages={[...(errors.billedDate ?? []), ...(errors.ids ?? [])]} />
      {state && !state.ok && !Object.keys(errors).length ? <p className="form-error" role="alert">{state.error}</p> : null}
    </form>
  );
}
