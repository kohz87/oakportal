"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, ConfirmDialog, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { FormSummary } from "../../../_shared/FormSummary";
import { useKeptForm } from "../../../_shared/use-kept-form";
import { completeTaskStageAction } from "../../actions/complete-task-stage-action";
import type { OutcomeKind } from "../_lib/outcome-kind";
import { outcomeLabel } from "../_lib/outcome-label";
import type { EnvelopeTypedReason } from "../_lib/load-envelope-stage-choices";
import { envelopeTypedHint } from "../_lib/envelope-typed-hint";
import { recordLabel } from "../_lib/record-label";
import { CompleteStageNotes } from "./CompleteStageNotes";

export interface CompleteStageFormProps {
  stageId: string;
  outcome: OutcomeKind | null;
  companies: SelectOption[] | null;
  /** The task company's generated documents, for the Generate Document stage; null when they cannot be listed (then the ID is typed). */
  documents?: SelectOption[] | null;
  /** The task company's e-signing envelopes, for the E-signing stage; null when they cannot be listed (then the ID is typed). */
  envelopes?: SelectOption[] | null;
  /** Why the envelope is typed, when envelopes is null. */
  envelopeTypedReason?: EnvelopeTypedReason | null;
  /** Where to start an envelope for the task company, shown while the picker is empty. */
  envelopeStartHref?: string;
  /** Link to generate a document for this company, shown while its picker is empty. */
  generateHref?: string;
  /** Checklist items still not ticked: the person is warned before the stage is completed with these open. */
  unticked?: readonly string[];
  /** Completing this stage completes the task: the person confirms that first. */
  isLast?: boolean;
}

// Completes the current stage. Stages with an outcome need the record it produced. With unticked checklist items, or when this
// is the last stage, the button asks first.
export function CompleteStageForm({ stageId, outcome, companies, documents = null, envelopes = null, envelopeTypedReason = null, envelopeStartHref, generateHref, unticked = [], isLast = false }: CompleteStageFormProps) {
  const [asking, setAsking] = useState(false);
  // Set when the person confirmed in the dialog, so the submit that follows goes through.
  const confirmedRef = useRef(false);
  const needsConfirm = unticked.length > 0 || isLast;
  const { state, blocked, formProps } = useKeptForm<ActionState>(completeTaskStageAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <>
    <form
      {...formProps}
      className="stack"
      onSubmit={(event) => {
        // Enter in a field submits the form too, so the question is asked here, not only on the button.
        if (needsConfirm && !confirmedRef.current) {
          event.preventDefault();
          setAsking(true);
          return;
        }
        confirmedRef.current = false;
        formProps.onSubmit(event);
      }}
    >
      <FormSummary state={state} shownKeys={["recordId"]} />
      <input type="hidden" name="stageId" value={stageId} />
      {outcome ? (
        <>
          <Field label="Outcome">
            <SelectInput name="outcomeType" options={[{ value: outcome, label: outcomeLabel(outcome) }]} />
          </Field>
          <Field label={recordLabel(outcome, outcome === "ESIGNING_ENVELOPE" && !envelopes)}>
            {outcome === "COMPANY" && companies ? (
              <CompanyPicker name="recordId" options={companies} emptyLabel="Choose a company" />
            ) : outcome === "GENERATED_DOCUMENT" && documents ? (
              <SelectInput name="recordId" options={[{ value: "", label: documents.length === 0 ? "None yet" : "Choose a document" }, ...documents]} style={{ maxWidth: "100%" }} />
            ) : outcome === "ESIGNING_ENVELOPE" && envelopes ? (
              <SelectInput name="recordId" options={[{ value: "", label: envelopes.length === 0 ? "No envelopes for this company yet" : "Choose an envelope" }, ...envelopes]} style={{ maxWidth: "100%" }} />
            ) : (
              <TextInput name="recordId" autoComplete="off" />
            )}
            {outcome === "ESIGNING_ENVELOPE" && !envelopes ? (
              <p className="foot-note">{envelopeTypedHint(envelopeTypedReason)}</p>
            ) : null}
            {outcome === "ESIGNING_ENVELOPE" && envelopes && envelopes.length === 0 ? (
              <p className="foot-note">
                {envelopeStartHref ? <><Link href={envelopeStartHref}>Start an envelope</Link>, then come back to link it.</> : "This company has no envelopes yet."}
              </p>
            ) : null}
            {outcome === "GENERATED_DOCUMENT" && documents && documents.length === 0 ? (
              <p className="foot-note">
                {generateHref ? <><Link href={generateHref}>Generate a document for this company</Link>, then come back to link it.</> : "No generated documents for this company yet."}
              </p>
            ) : null}
            <FieldMessages name="recordId" messages={errors.recordId} />
          </Field>
        </>
      ) : null}
      <Field label="Notes (optional)">
        <TextArea name="notes" rows={2} maxLength={5000} />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>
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
        formProps.ref.current?.requestSubmit();
      }}
      onCancel={() => setAsking(false)}
    >
      <CompleteStageNotes unticked={unticked} isLast={isLast} />
    </ConfirmDialog>
    </>
  );
}
