"use client";

import { useEffect } from "react";
import { Button, DateInput, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FormSummary } from "../../../_shared/FormSummary";
import { useKeptForm } from "../../../_shared/use-kept-form";
import { confirmFinancialPeriodAction } from "../actions/confirm-financial-period-action";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";

const SHOWN_KEYS = ["periodStart", "periodEnd", "notes"];

export interface SetPeriodFormProps {
  companyId: string;
  onDone: () => void;
}

export function SetPeriodForm({ companyId, onDone }: SetPeriodFormProps) {
  // Required dates are checked on the server and shown beside the field (no browser pop-up); what was typed stays.
  const { state, blocked, formProps } = useKeptForm<ActionState>(confirmFinancialPeriodAction, null, "Period saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="companyId" value={companyId} />
      <p className="foot-note">A financial period normally runs year end to year end. Use this when a period was shorter or longer, for example a first period of up to 18 months. Deadlines are planned again from it.</p>
      <Field label="Starts on">
        <DateInput name="periodStart" todayShortcut={false} required />
      </Field>
      <FieldErrorText name="periodStart" errors={errors.periodStart} />
      <Field label="Ends on">
        <DateInput name="periodEnd" todayShortcut={false} required />
      </Field>
      <FieldErrorText name="periodEnd" errors={errors.periodEnd} />
      <Field label="Note (optional)">
        <TextInput name="notes" maxLength={1000} />
        <FieldErrorText name="notes" errors={errors.notes} />
      </Field>
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Save period
        </Button>
      </div>
    </form>
  );
}
