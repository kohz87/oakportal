"use client";

import { useEffect } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Button, CountedTextInput, Field, TextInput } from "@/components/ui";
import { saveSsicAction } from "../actions/save-ssic-action";

export interface SsicFormValues {
  id: string;
  code: string;
  description: string;
}

export interface SsicFormProps {
  ssic?: SsicFormValues;
  onDone: () => void;
}

// Adds an SSIC code, or changes one. Errors stay on the form and the typed values stay after a failed save.
export function SsicForm({ ssic, onDone }: SsicFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveSsicAction, null);
  useSavedToast(state, "SSIC code saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      {ssic ? <input type="hidden" name="ssicId" value={ssic.id} /> : null}
      <Field label="Code">
        <TextInput name="code" required inputMode="numeric" maxLength={5} autoComplete="off" defaultValue={ssic?.code ?? ""} />
        <span className="foot-note">5 digits, for example 62011</span>
        <FieldMessages name="code" messages={errors.code} />
      </Field>
      <Field label="Description">
        <CountedTextInput name="description" required limit={300} defaultValue={ssic?.description ?? ""} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      {ssic ? <p className="foot-note">Companies that already hold the old code keep it.</p> : null}
      <p className="form-error" role="alert">{formSummaryText(state, ["code", "description"])}</p>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {ssic ? "Save" : "Add code"}
        </Button>
      </div>
    </form>
  );
}
