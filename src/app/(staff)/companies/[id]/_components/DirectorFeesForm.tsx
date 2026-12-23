"use client";

import { useEffect } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { CURRENCY_OPTIONS } from "@/app/(staff)/money/fx/_lib/currency-options";
import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { saveDirectorFeesAction } from "../actions/save-director-fees-action";
import { FieldErrorText } from "./FieldErrorText";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FormMessage } from "./FormMessage";

export interface DirectorFeesFormProps {
  companyId: string;
  /** The entry being changed ("" adds a year). */
  feesId: string;
  /** Year end as "2025-12-31". */
  yearEnd: string;
  amount: string;
  currency: string;
  onDone: () => void;
}

const SHOWN_KEYS = ["financialYearEnd", "amountCents", "currency"];

// One financial year's directors' fees: the year end, the total and its currency.
export function DirectorFeesForm({ companyId, feesId, yearEnd, amount, currency, onDone }: DirectorFeesFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveDirectorFeesAction, null, "Directors' fees saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  const listed = [{ value: "SGD", label: "SGD · Singapore dollar" }, ...CURRENCY_OPTIONS];
  // An entry kept in a currency that is not on the list still shows its own.
  const currencies = listed.some((option) => typeof option !== "string" && option.value === currency) ? listed : [{ value: currency, label: currency }, ...listed];
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="feesId" value={feesId} />
      <Field label="Financial year ended">
        <DateInput name="financialYearEnd" todayShortcut={false} required defaultValue={yearEnd} />
        <FieldErrorText name="financialYearEnd" errors={errors.financialYearEnd} />
      </Field>
      <Field label="Total fees for the year">
        <TextInput name="amount" inputMode="decimal" placeholder="e.g. 24000.00" required defaultValue={amount} />
        <FieldErrorText name="amountCents" errors={errors.amountCents} />
      </Field>
      <Field label="Currency">
        <SelectInput name="currency" options={currencies} defaultValue={currency} />
        <FieldErrorText name="currency" errors={errors.currency} />
      </Field>
      <p className="foot-note">Documents already made keep the amount they were made with.</p>
      <FormMessage message={formErrorText(state, SHOWN_KEYS)} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Save
        </Button>
      </div>
    </form>
  );
}
