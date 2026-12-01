"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { confirmFinancialPeriodAction } from "../actions/confirm-financial-period-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";

export interface SetPeriodFormProps {
  companyId: string;
  onDone: () => void;
}

export function SetPeriodForm({ companyId, onDone }: SetPeriodFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(confirmFinancialPeriodAction, null);
  useSavedToast(state, "Period saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <p className="foot-note">A financial period normally runs year end to year end. Use this when a period was shorter or longer, for example a first period of up to 18 months. Deadlines are planned again from it.</p>
      <Field label="Starts on">
        <TextInput name="periodStart" type="date" required />
      </Field>
      <FieldErrorText errors={errors.periodStart} />
      <Field label="Ends on">
        <TextInput name="periodEnd" type="date" required />
      </Field>
      <FieldErrorText errors={errors.periodEnd} />
      <Field label="Note (optional)">
        <TextInput name="notes" maxLength={1000} />
      </Field>
      <FormMessage message={formErrorText(state, ["periodStart", "periodEnd", "notes"])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Save period
        </Button>
      </div>
    </form>
  );
}
