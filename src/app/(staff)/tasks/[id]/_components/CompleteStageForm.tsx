"use client";

import { useActionState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { completeTaskStageAction } from "../../actions/complete-task-stage-action";
import type { OutcomeKind } from "../_lib/outcome-kind";
import { outcomeLabel } from "../_lib/outcome-label";
import { recordLabel } from "../_lib/record-label";

export interface CompleteStageFormProps {
  stageId: string;
  outcome: OutcomeKind | null;
  companies: SelectOption[] | null;
}

// Completes the current stage. Stages with an outcome need the record it produced.
export function CompleteStageForm({ stageId, outcome, companies }: CompleteStageFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(completeTaskStageAction, null);
  const messages = failureMessages(state);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="stageId" value={stageId} />
      {outcome ? (
        <>
          <Field label="Outcome">
            <SelectInput name="outcomeType" options={[{ value: outcome, label: outcomeLabel(outcome) }]} />
          </Field>
          <Field label={recordLabel(outcome)}>
            {outcome === "COMPANY" && companies ? (
              <CompanyPicker name="recordId" options={companies} emptyLabel="Choose a company" />
            ) : (
              <TextInput name="recordId" autoComplete="off" />
            )}
          </Field>
        </>
      ) : null}
      <Field label="Notes (optional)">
        <TextArea name="notes" rows={2} maxLength={5000} />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Complete this stage
        </Button>
      </div>
    </form>
  );
}
