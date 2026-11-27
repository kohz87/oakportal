"use client";

import { Field, SelectInput, TextArea } from "@/components/ui";
import { EXPRESSION_MODE_OPTIONS } from "../_lib/milestone-options";
import type { ExpressionMode, MilestoneDraft } from "../_lib/milestone-draft";
import { switchExpressionMode } from "../_lib/switch-expression-mode";
import { MilestoneSimpleFields } from "./MilestoneSimpleFields";

export interface MilestoneExpressionFieldProps {
  value: MilestoneDraft;
  onChange: (next: MilestoneDraft) => void;
}

// The date rule of one milestone: simple fields, or JSON for rules the simple fields cannot show.
export function MilestoneExpressionField({ value, onChange }: MilestoneExpressionFieldProps) {
  return (
    <div className="stack form-gap">
      <Field label="How to write the date rule">
        <SelectInput
          options={EXPRESSION_MODE_OPTIONS}
          value={value.mode}
          onChange={(event) => onChange(switchExpressionMode(value, event.target.value as ExpressionMode))}
        />
      </Field>
      {value.mode === "simple" ? (
        <MilestoneSimpleFields value={value.simple} onChange={(simple) => onChange({ ...value, simple })} />
      ) : (
        <Field label="Date rule as JSON">
          <TextArea className="mono" rows={8} spellCheck={false} value={value.json} onChange={(event) => onChange({ ...value, json: event.target.value })} />
        </Field>
      )}
    </div>
  );
}
