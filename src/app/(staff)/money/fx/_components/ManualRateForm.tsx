"use client";

import { useEffect, useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";
import { CURRENCY_OPTIONS, OTHER_CURRENCY } from "../_lib/currency-options";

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
  const [choice, setChoice] = useState(rate?.sourceCurrency ?? "");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {rate ? <input type="hidden" name="rateId" value={rate.id} /> : null}
      <Field label="Currency">
        <SelectInput
          name="sourceCurrency"
          defaultValue={rate?.sourceCurrency ?? ""}
          options={[{ value: "", label: "Choose a currency" }, ...(rate && !CURRENCY_OPTIONS.some((option) => typeof option !== "string" && option.value === rate.sourceCurrency) ? [rate.sourceCurrency] : []), ...CURRENCY_OPTIONS, { value: OTHER_CURRENCY, label: "Other currency…" }]}
          required
          disabled={rate !== undefined}
          onChange={(event) => setChoice(event.target.value)}
        />
        {choice === OTHER_CURRENCY ? <TextInput name="otherCurrency" maxLength={3} placeholder="Three-letter code, for example NOK" aria-label="Currency code" /> : null}
        <FieldMessages name="sourceCurrency" messages={errors.sourceCurrency} />
      </Field>
      <Field label="Rate to SGD">
        <TextInput name="rate" inputMode="decimal" defaultValue={rate?.rate ?? ""} placeholder="For example: 1.3500" required />
        <FieldMessages name="rate" messages={errors.rate} />
        {errors.rate ? null : <span className="foot-note">Singapore dollars for one unit of the currency, with up to eight decimals.</span>}
      </Field>
      <Field label="Rate date">
        <DateInput name="rateDate" defaultValue={rate?.rateDayKey ?? ""} required />
        <FieldMessages name="rateDate" messages={errors.rateDate} />
      </Field>
      <Field label="Reason (optional)">
        <TextInput name="reason" maxLength={500} defaultValue={rate?.manualReason ?? ""} />
        <FieldMessages name="reason" messages={errors.reason} />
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
