"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, DateInput, Field } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { endOfficerAction } from "../actions/end-officer-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";

export interface EndOfficerFormProps {
  companyId: string;
  officerId: string;
  name: string;
  onDone: () => void;
}

export function EndOfficerForm({ companyId, officerId, name, onDone }: EndOfficerFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(endOfficerAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="officerId" value={officerId} />
      <p className="foot-note">{"Ends the appointment of " + name + ". The row stays in the history."}</p>
      <Field label="Cessation date">
        <DateInput name="cessationDate" required />
        <FieldErrorText name="cessationDate" errors={errors.cessationDate} />
      </Field>
      <FormMessage message={formErrorText(state, ["cessationDate"])} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          End appointment
        </Button>
      </div>
    </form>
  );
}
