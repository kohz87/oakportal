"use client";

import { useActionState, useEffect } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Field, TextInput } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";

export interface ManualRateFormProps {
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  /** Set when editing; the currency and the rate's id are then fixed. */
  rate?: ExchangeRateDto;
  onDone: () => void;
  onCancel: () => void;
}

// Add or edit one manual rate to SGD. The form stays open on error and closes on success.
export function ManualRateForm({ action, rate, onDone, onCancel }: ManualRateFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="stack">
      {rate ? <input type="hidden" name="rateId" value={rate.id} /> : null}
      <Field label="Currency">
        <TextInput name="sourceCurrency" defaultValue={rate?.sourceCurrency ?? ""} placeholder="USD" maxLength={3} required disabled={rate !== undefined} />
      </Field>
      <Field label="Rate to SGD">
        <TextInput name="rate" inputMode="decimal" defaultValue={rate?.rate ?? ""} placeholder="1.2700" required />
      </Field>
      <Field label="Rate date">
        <TextInput name="rateDate" type="date" defaultValue={rate?.rateDayKey ?? ""} required />
      </Field>
      <Field label="Reason (optional)">
        <TextInput name="reason" maxLength={500} defaultValue={rate?.manualReason ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="tools">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {rate ? "Save rate" : "Add rate"}
        </Button>
      </div>
    </form>
  );
}
