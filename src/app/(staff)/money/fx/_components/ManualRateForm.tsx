"use client";

import { useEffect } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Field, TextInput } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";

const SHOWN_KEYS = ["sourceCurrency", "rate", "rateDate", "reason"];

export interface ManualRateFormProps {
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  /** Set when editing; the currency and the rate's id are then fixed. */
  rate?: ExchangeRateDto;
  onDone: () => void;
  onCancel: () => void;
}

// Add or edit one manual rate to SGD. The form stays open on error and closes on success.
export function ManualRateForm({ action, rate, onDone, onCancel }: ManualRateFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null, "Rate saved");
  const errors = state && !state.ok ? state.fieldErrors : {};
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {rate ? <input type="hidden" name="rateId" value={rate.id} /> : null}
      <Field label="Currency">
        <TextInput name="sourceCurrency" defaultValue={rate?.sourceCurrency ?? ""} placeholder="USD" maxLength={3} required disabled={rate !== undefined} />
        <FieldMessages messages={errors.sourceCurrency} />
      </Field>
      <Field label="Rate to SGD">
        <TextInput name="rate" inputMode="decimal" defaultValue={rate?.rate ?? ""} placeholder="1.2700" required />
        <FieldMessages messages={errors.rate} />
      </Field>
      <Field label="Rate date">
        <TextInput name="rateDate" type="date" defaultValue={rate?.rateDayKey ?? ""} required />
        <FieldMessages messages={errors.rateDate} />
      </Field>
      <Field label="Reason (optional)">
        <TextInput name="reason" maxLength={500} defaultValue={rate?.manualReason ?? ""} />
        <FieldMessages messages={errors.reason} />
      </Field>
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {rate ? "Save rate" : "Add rate"}
        </Button>
      </div>
    </form>
  );
}
