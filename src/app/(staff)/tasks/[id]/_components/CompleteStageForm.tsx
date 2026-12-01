"use client";

import { useActionState, useRef, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, ConfirmDialog, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { completeTaskStageAction } from "../../actions/complete-task-stage-action";
import type { OutcomeKind } from "../_lib/outcome-kind";
import { outcomeLabel } from "../_lib/outcome-label";
import { recordLabel } from "../_lib/record-label";
import { CompleteStageNotes } from "./CompleteStageNotes";

export interface CompleteStageFormProps {
  stageId: string;
  outcome: OutcomeKind | null;
  companies: SelectOption[] | null;
  /** Checklist items still not ticked: the person is warned before the stage is completed with these open. */
  unticked?: readonly string[];
  /** Completing this stage completes the task: the person confirms that first. */
  isLast?: boolean;
}

// Completes the current stage. Stages with an outcome need the record it produced. With unticked checklist items, or when this
// is the last stage, the button asks first.
export function CompleteStageForm({ stageId, outcome, companies, unticked = [], isLast = false }: CompleteStageFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [asking, setAsking] = useState(false);
  // Set when the person confirmed in the dialog, so the submit that follows goes through.
  const confirmedRef = useRef(false);
  const needsConfirm = unticked.length > 0 || isLast;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(completeTaskStageAction, null);
  const messages = failureMessages(state);
  return (
    <>
    <form
      ref={formRef}
      action={formAction}
      className="stack"
      onSubmit={(event) => {
        // Enter in a field submits the form too, so the question is asked here, not only on the button.
        if (needsConfirm && !confirmedRef.current) {
          event.preventDefault();
          setAsking(true);
          return;
        }
        confirmedRef.current = false;
      }}
    >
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
          {isLast ? "Complete task" : "Complete this stage"}
        </Button>
      </div>
    </form>
    <ConfirmDialog
      open={asking}
      title={isLast ? "Complete this stage and the task?" : "Complete this stage?"}
      confirmLabel={isLast ? "Complete task" : "Complete stage"}
      onConfirm={() => {
        setAsking(false);
        confirmedRef.current = true;
        formRef.current?.requestSubmit();
      }}
      onCancel={() => setAsking(false)}
    >
      <CompleteStageNotes unticked={unticked} isLast={isLast} />
    </ConfirmDialog>
    </>
  );
}
