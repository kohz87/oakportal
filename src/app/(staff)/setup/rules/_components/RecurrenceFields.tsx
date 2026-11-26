"use client";

import { Field, SelectInput, TextInput } from "@/components/ui";
import { RECURRENCE_KIND_OPTIONS, type RecurrenceDraft, type RecurrenceKind } from "../_lib/recurrence-draft";

export interface RecurrenceFieldsProps {
  value: RecurrenceDraft;
  onChange: (next: RecurrenceDraft) => void;
}

// How often the rule repeats. Only the custom kind asks for a number of months.
export function RecurrenceFields({ value, onChange }: RecurrenceFieldsProps) {
  return (
    <>
      <Field label="How often">
        <SelectInput
          options={RECURRENCE_KIND_OPTIONS}
          value={value.kind}
          onChange={(event) => onChange({ ...value, kind: event.target.value as RecurrenceKind })}
        />
      </Field>
      {value.kind === "CUSTOM" ? (
        <Field label="Months between deadlines">
          <TextInput inputMode="numeric" value={value.interval} onChange={(event) => onChange({ ...value, interval: event.target.value })} />
        </Field>
      ) : null}
    </>
  );
}
