"use client";

import { endSentence } from "@/lib/labels/end-sentence";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect, type ReactNode } from "react";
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
  /** Another way out, at the left of the buttons: Remove end date. */
  children?: ReactNode;
}

export function EndOfficerForm({ companyId, officerId, name, onDone, children }: EndOfficerFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(endOfficerAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = formErrors(state);
  return (
    <form {...formProps} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="officerId" value={officerId} />
      <p className="foot-note">{endSentence("Ends the appointment of " + name) + " The row stays in the history."}</p>
      <Field label="Cessation date">
        <DateInput name="cessationDate" required />
        <FieldErrorText name="cessationDate" errors={errors.cessationDate} />
      </Field>
      <FormMessage message={formErrorText(state, ["cessationDate"])} />
      <div className="acts end dlg-foot">
        {children}
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          End appointment
        </Button>
      </div>
    </form>
  );
}
