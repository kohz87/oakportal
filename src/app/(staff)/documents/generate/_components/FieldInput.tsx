"use client";

import { useId } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import { TextInput } from "@/components/ui/TextInput";
import { TimeInput } from "@/components/ui/TimeInput";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatFieldValue } from "@/lib/templates/fields/format-field-value";

export interface FieldInputProps {
  spec: FieldSpec;
  name: string;
  value: string;
  /** Why the value cannot be used yet, shown under the control and set on it as aria-invalid. */
  problem?: string;
  /** Shown in an empty text box. */
  placeholder?: string;
  /** A quiet line under the control ("Only for ZZ Kopi Lane"). */
  hint?: string;
  onChange: (value: string) => void;
}

// One value's control, from its type: a date box, a time box, a number or amount box, a tick box for yes or no, a long text box, a dropdown
// of choices, or a plain text box. An amount is grouped when it leaves the box and shows "S$" before it.
export function FieldInput({ spec, name, value, problem, placeholder, hint, onChange }: FieldInputProps) {
  const errorId = useId();
  const invalid = problem ? true : undefined;
  const describedBy = problem ? errorId : undefined;
  const error = problem ? (
    <span id={errorId} className="form-error" role="alert" data-field-error>
      {problem}
    </span>
  ) : null;

  if (spec.type === "boolean") {
    return (
      <div className="field-check">
        <label className="check-row">
          <input type="checkbox" name={name} checked={value === "yes"} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.checked ? "yes" : "no")} />
          <span>{spec.label}</span>
        </label>
        {hint ? <span className="foot-note">{hint}</span> : null}
        {error}
      </div>
    );
  }

  const control =
    spec.type === "date" ? (
      <DateInput name={name} value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "time" ? (
      <TimeInput name={name} value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "currency" ? (
      <span className="money-input">
        <span className="money-prefix" aria-hidden="true">
          S$
        </span>
        <TextInput
          name={name}
          inputMode="decimal"
          value={value}
          aria-invalid={invalid} aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => {
            if (!problem) onChange(formatFieldValue(value.replace(/^S\$/i, "").trim(), "currency").text);
          }}
        />
      </span>
    ) : spec.type === "number" ? (
      <TextInput name={name} inputMode="decimal" value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
    ) : spec.type === "textarea" ? (
      <TextArea
        name={name}
        rows={spec.key === "resolution.items" ? 8 : 4}
        value={value}
        maxLength={5000}
        placeholder={spec.key === "resolution.items" ? "Subject of the resolutions (optional)\n## FIRST RESOLUTION HEADING\nRESOLVED that ...\n## SECOND RESOLUTION HEADING\nRESOLVED that ..." : placeholder}
        aria-invalid={invalid} aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
    ) : spec.type === "choice" ? (
      <SelectInput
        name={name}
        value={value}
        aria-invalid={invalid} aria-describedby={describedBy}
        options={[{ value: "", label: "Choose…" }, ...spec.choices]}
        onChange={(event) => onChange(event.target.value)}
      />
    ) : (
      <TextInput name={name} value={value} maxLength={500} aria-invalid={invalid} aria-describedby={describedBy} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    );

  return (
    <Field label={spec.label}>
      {control}
      {hint ? <span className="foot-note">{hint}</span> : null}
      {error}
    </Field>
  );
}
