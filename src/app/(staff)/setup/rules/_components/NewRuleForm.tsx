"use client";

import { useActionState, useState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { createRuleAction } from "../actions/create-rule-action";
import type { PresetSummary } from "../_lib/rule-authority";
import { FormErrorList } from "./FormErrorList";
import { NewRuleScratchFields } from "./NewRuleScratchFields";

export interface NewRuleFormProps {
  presets: PresetSummary[];
  // Codes of rules that already have an open draft. Staging a preset for one of them replaces that draft.
  draftCodes: string[];
  onCancel: () => void;
}

// Builds a rule from scratch, or stages a reviewed preset as a draft. Nothing is published here.
export function NewRuleForm({ presets, draftCodes, onCancel }: NewRuleFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(createRuleAction, null);
  const [startFrom, setStartFrom] = useState("SCRATCH");
  const [confirmed, setConfirmed] = useState(false);
  const options = [
    { value: "SCRATCH", label: "From scratch" },
    ...presets.map((preset) => ({ value: preset.code, label: preset.name + " (" + preset.authority + ")" })),
  ];
  // Server paths such as "definition.milestones.0.key" name the fields milestoneKey, milestoneName, code and name.
  const invalid = new Set(
    state && !state.ok
      ? Object.keys(state.fieldErrors).map((key) => key.replace(/^definition\./, "").replace(/^milestones\.0\.(\w)/, (_, first: string) => "milestone" + first.toUpperCase()))
      : [],
  );
  const preset = presets.find((item) => item.code === startFrom);
  const replacesDraft = preset !== undefined && draftCodes.includes(preset.code);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (replacesDraft && !confirmed) {
          event.preventDefault();
          setConfirmed(true);
        }
      }}
      className="stack"
    >
      <Field label="Start from">
        <SelectInput name="startFrom" options={options} value={startFrom} onChange={(event) => {
            setStartFrom(event.target.value);
            setConfirmed(false);
          }} />
      </Field>
      {preset ? <p className="foot-note">{preset.plainRule}</p> : <NewRuleScratchFields invalid={invalid} />}
      {replacesDraft ? (
        <p className="form-error full" role="alert">
          This rule already has an open draft. Staging the preset replaces that draft and its unsaved changes are lost.
          {confirmed ? " Press the button again to confirm." : ""}
        </p>
      ) : null}
      <p className="foot-note">The rule is saved as a draft. Nothing is published until you publish it.</p>
      <FormErrorList state={state} />
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>{preset ? (replacesDraft && confirmed ? "Replace draft with preset" : "Stage preset as draft") : "Create rule"}</Button>
      </div>
    </form>
  );
}
