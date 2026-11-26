"use client";

import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { BusinessDayMode, MilestoneDraft, MilestoneType } from "../_lib/milestone-draft";
import { BUSINESS_DAY_OPTIONS, MILESTONE_TYPE_OPTIONS } from "../_lib/milestone-options";
import { InlineErrors } from "./InlineErrors";
import { MilestoneExpressionField } from "./MilestoneExpressionField";

export interface MilestoneEditorProps {
  index: number;
  value: MilestoneDraft;
  errors: string[];
  onChange: (next: MilestoneDraft) => void;
  onRemove: () => void;
}

// One milestone of the draft: its key, name, type, business-day rule and date rule.
export function MilestoneEditor({ index, value, errors, onChange, onRemove }: MilestoneEditorProps) {
  const set = (patch: Partial<MilestoneDraft>) => onChange({ ...value, ...patch });
  return (
    <div className="stack">
      <div className="card-h">
        <h3>{"Milestone " + (index + 1)}</h3>
        <Button size="sm" variant="ghost" onClick={onRemove}>Remove milestone</Button>
      </div>
      <Field label="Key">
        <TextInput value={value.key} onChange={(event) => set({ key: event.target.value })} />
      </Field>
      <Field label="Name">
        <TextInput value={value.name} onChange={(event) => set({ name: event.target.value })} />
      </Field>
      <Field label="Type">
        <SelectInput options={MILESTONE_TYPE_OPTIONS} value={value.type} onChange={(event) => set({ type: event.target.value as MilestoneType })} />
      </Field>
      <Field label="Business-day adjustment">
        <SelectInput
          options={BUSINESS_DAY_OPTIONS}
          value={value.businessDayAdjustment}
          onChange={(event) => set({ businessDayAdjustment: event.target.value as BusinessDayMode })}
        />
      </Field>
      <Field label="Description">
        <TextArea rows={2} value={value.description} onChange={(event) => set({ description: event.target.value })} />
      </Field>
      <label className="field">
        <input type="checkbox" checked={value.isActive} onChange={(event) => set({ isActive: event.target.checked })} />
        Active
      </label>
      <MilestoneExpressionField value={value} onChange={onChange} />
      <InlineErrors messages={errors} />
    </div>
  );
}
