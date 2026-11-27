"use client";

import { Field, SelectInput, TextInput } from "@/components/ui";
import {
  SIMPLE_KIND_OPTIONS,
  SIMPLE_SOURCE_OPTIONS,
  type SimpleExpressionDraft,
  type SimpleExpressionKind,
  type SimpleSource,
} from "../_lib/simple-expression-draft";

export interface MilestoneSimpleFieldsProps {
  value: SimpleExpressionDraft;
  onChange: (next: SimpleExpressionDraft) => void;
}

// The simple date rule: a kind, then only the numbers and the date that kind uses.
export function MilestoneSimpleFields({ value, onChange }: MilestoneSimpleFieldsProps) {
  const set = (patch: Partial<SimpleExpressionDraft>) => onChange({ ...value, ...patch });
  const usesDay = value.kind === "DAY_OF_MONTH" || value.kind === "FIXED_DATE_IN_ASSESSMENT_YEAR";
  const usesMonth = value.kind === "FIXED_DATE_IN_ASSESSMENT_YEAR";
  const usesAmount = value.kind === "ADD_CALENDAR_DAYS" || value.kind === "ADD_MONTHS_MONTH_END";
  return (
    <div className="stack form-gap">
      <Field label="Date rule">
        <SelectInput
          options={SIMPLE_KIND_OPTIONS}
          value={value.kind}
          onChange={(event) => set({ kind: event.target.value as SimpleExpressionKind })}
        />
      </Field>
      {usesDay ? (
        <Field label="Day">
          <TextInput inputMode="numeric" value={value.day} onChange={(event) => set({ day: event.target.value })} />
        </Field>
      ) : null}
      {usesMonth ? (
        <Field label="Month (1 to 12)">
          <TextInput inputMode="numeric" value={value.month} onChange={(event) => set({ month: event.target.value })} />
        </Field>
      ) : null}
      {usesAmount ? (
        <>
          <Field label="Counts from">
            <SelectInput
              options={SIMPLE_SOURCE_OPTIONS}
              value={value.source}
              onChange={(event) => set({ source: event.target.value as SimpleSource })}
            />
          </Field>
          <Field label={value.kind === "ADD_CALENDAR_DAYS" ? "Days after" : "Months after"}>
            <TextInput inputMode="numeric" value={value.amount} onChange={(event) => set({ amount: event.target.value })} />
          </Field>
        </>
      ) : null}
    </div>
  );
}
