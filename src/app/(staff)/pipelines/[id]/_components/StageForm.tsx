"use client";

import { useEffect, useState } from "react";
import { Button, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FormSummary } from "../../../_shared/FormSummary";
import { useKeptForm } from "../../../_shared/use-kept-form";
import { saveStageAction } from "../../actions/save-stage-action";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { STAGE_TYPE_OPTIONS } from "../../_lib/stage-type-labels";
import type { DraftRow } from "../_lib/to-draft-rows";
import { parseKeptSettings } from "../../_lib/parse-kept-settings";
import { StageSettingsFields } from "./StageSettingsFields";

// The fields that show their own message beside the input. Anything else a failure says is listed in the summary.
const SHOWN_KEYS = ["name", "limitDays"];

export interface StageFormProps {
  versionId: string;
  stage?: DraftRow;
  branchOptions: SelectOption[];
  onDone: () => void;
  onCancel: () => void;
}

// Adds a stage to the draft (no stage given) or edits one (stage given).
export function StageForm({ versionId, stage, branchOptions, onDone, onCancel }: StageFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveStageAction, null, "Stage saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const [actionType, setActionType] = useState(stage?.actionType ?? "MANUAL");
  const errors = state && !state.ok ? state.fieldErrors : {};
  const branchChoices: SelectOption[] = [{ value: "", label: "No branch" }, ...branchOptions];
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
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
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Type">
        <SelectInput name="actionType" options={STAGE_TYPE_OPTIONS} value={actionType} onChange={(event) => setActionType(event.target.value)} />
      </Field>
      <StageSettingsFields key={actionType} actionType={actionType} saved={stage && stage.actionType === actionType ? parseKeptSettings(stage.keptSettings) : {}} />
      <Field label="Description (optional)">
        <TextInput name="description" maxLength={2000} defaultValue={stage?.description ?? ""} />
      </Field>
      <Field label="Time limit in days (optional)">
        <TextInput name="limitDays" type="number" min={1} max={365} step={1} defaultValue={stage?.limitDays ? String(stage.limitDays) : ""} />
        <FieldMessages name="limitDays" messages={errors.limitDays} />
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
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {stage ? "Save stage" : "Add stage"}
        </Button>
      </div>
    </form>
  );
}
