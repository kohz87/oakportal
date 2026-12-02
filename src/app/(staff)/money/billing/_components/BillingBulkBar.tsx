"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, DateInput, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { BillingBulkList } from "./BillingBulkList";
import { markOccurrencesBilledAction } from "../actions/mark-occurrences-billed-action";

export interface BillingBulkBarProps {
  /** The lines to mark: they are listed, totalled and posted, exactly these. */
  rows: readonly OccurrenceDto[];
  defaultBilledDate: string;
  onDone: () => void;
  onCancel: () => void;
}

// The form inside the "Mark as billed" dialog: a billed date and an invoice reference for the ticked occurrences.
export function BillingBulkBar({ rows, defaultBilledDate, onDone, onCancel }: BillingBulkBarProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(markOccurrencesBilledAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="money-form">
      {rows.map((row) => (
        <input key={row.id} type="hidden" name="ids" value={row.id} />
      ))}
      <BillingBulkList rows={rows} />
      <Field label="Billed date">
        <DateInput name="billedDate" required defaultValue={defaultBilledDate} />
        <FieldMessages name="billedDate" messages={errors.billedDate} />
      </Field>
      <Field label="Invoice reference (optional)">
        <TextInput name="externalReference" maxLength={200} placeholder="For example: INV-0412" />
      </Field>
      <FieldMessages name="ids" messages={errors.ids} />
      {state && !state.ok && !Object.keys(errors).length ? <p className="form-error" role="alert">{state.error}</p> : null}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked || rows.length === 0}>
          {"Mark " + rows.length + " as billed"}
        </Button>
      </div>
    </form>
  );
}
