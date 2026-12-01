"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { enterOccurrenceQuantityAction } from "../actions/enter-occurrence-quantity-action";

export interface QuantityFormProps {
  occurrenceId: string;
  currentQuantity?: string | null;
  onDone: () => void;
}

// Enters the quantity billed for one tiered occurrence. The amount is priced from the fee line's tiers on save.
export function QuantityForm({ occurrenceId, currentQuantity, onDone }: QuantityFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(enterOccurrenceQuantityAction, null);
  useSavedToast(state, "Quantity saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="id" value={occurrenceId} />
      <Field label="Quantity">
        <TextInput name="quantity" inputMode="decimal" required placeholder="For example: 12 or 12.50" defaultValue={currentQuantity ?? ""} />
      </Field>
      <FieldMessages name="quantity" messages={errors.quantity} />
      <p className="form-error" role="alert">{formSummaryText(state, ["quantity"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Save quantity</Button>
      </div>
    </form>
  );
}
