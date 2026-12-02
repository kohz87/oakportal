"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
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
  const { state, blocked, formProps } = useKeptForm<ActionState>(enterOccurrenceQuantityAction, null);
  useSavedToast(state, "Quantity saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="id" value={occurrenceId} />
      <Field label="Quantity">
        <TextInput name="quantity" inputMode="decimal" required placeholder="For example: 12 or 12.50" defaultValue={currentQuantity ?? ""} />
        <FieldMessages name="quantity" messages={errors.quantity} />
      </Field>
      <p className="form-error" role="alert">{formSummaryText(state, ["quantity"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Save quantity</Button>
      </div>
    </form>
  );
}
