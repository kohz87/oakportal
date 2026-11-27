"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { saveStageAction } from "../../actions/save-stage-action";
import { STAGE_TYPE_OPTIONS } from "../../_lib/stage-type-labels";
import type { DraftRow } from "../_lib/to-draft-rows";
import { parseKeptSettings } from "../../_lib/parse-kept-settings";
import { StageSettingsFields } from "./StageSettingsFields";

export interface StageFormProps {
  versionId: string;
  stage?: DraftRow;
  branchOptions: SelectOption[];
  onDone: () => void;
  onCancel: () => void;
}

// Adds a stage to the draft (no stage given) or edits one (stage given).
export function StageForm({ versionId, stage, branchOptions, onDone, onCancel }: StageFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveStageAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const [actionType, setActionType] = useState(stage?.actionType ?? "MANUAL");
  const messages = failureMessages(state);
  const branchChoices: SelectOption[] = [{ value: "", label: "No branch" }, ...branchOptions];
  return (
    <form action={formAction} className="stack">
      {stage ? (
        <>
          <input type="hidden" name="stageId" value={stage.id} />
          <input type="hidden" name="keptSettings" value={stage.keptSettings} />
          <input type="hidden" name="originalActionType" value={stage.actionType} />
        </>
      ) : (
        <input type="hidden" name="versionId" value={versionId} />
      )}
      <Field label="Name">
        <TextInput name="name" required maxLength={200} defaultValue={stage?.name ?? ""} />
      </Field>
      <Field label="Type">
        <SelectInput name="actionType" options={STAGE_TYPE_OPTIONS} value={actionType} onChange={(event) => setActionType(event.target.value)} />
      </Field>
      <StageSettingsFields key={actionType} actionType={actionType} saved={stage && stage.actionType === actionType ? parseKeptSettings(stage.keptSettings) : {}} />
      <Field label="Description (optional)">
        <TextInput name="description" maxLength={2000} defaultValue={stage?.description ?? ""} />
      </Field>
      <Field label="Time limit in days (optional)">
        <TextInput name="limitDays" inputMode="numeric" maxLength={3} defaultValue={stage?.limitDays ? String(stage.limitDays) : ""} />
      </Field>
      <label className="foot-note row-center">
        <input type="checkbox" name="isRequired" defaultChecked={stage ? stage.isRequired : true} /> Required before the
        task can complete
      </label>
      <Field label="Branch to (optional)">
        <SelectInput name="branchTargetId" options={branchChoices} defaultValue={stage?.branchTargetId ?? ""} />
      </Field>
      <p className="foot-note row-center">A branch runs when the stage produces its outcome. Stages in between are skipped.</p>
      <Field label="Checklist (one item per line)">
        <TextArea name="checklist" rows={4} defaultValue={stage?.checklistText ?? ""} />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {stage ? "Save stage" : "Add stage"}
        </Button>
      </div>
    </form>
  );
}
